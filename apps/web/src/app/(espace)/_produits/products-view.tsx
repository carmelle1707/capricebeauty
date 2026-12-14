'use client';

import { hasPermission, type ProductCategoryDto, type ProductDto } from '@caprice/types';
import {
  productCategorySchema,
  productCreateSchema,
  productSchema,
  STOCK_ENTRY_LABELS,
  STOCK_ENTRY_TYPES,
  type StockEntryType,
  stockEntrySchema,
} from '@caprice/validation';
import { type FormEvent, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import {
  Button,
  CheckboxField,
  Field,
  FormMessage,
  SelectField,
  TextAreaField,
} from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { type FieldErrors, issuesToErrors, parseAmount } from '@/lib/form-input';
import { formatFcfa } from '@/lib/service-format';
import { useSession } from '@/lib/session';
import { useApiResource } from '@/lib/use-api-resource';

type DialogState =
  | { kind: 'category'; category: ProductCategoryDto | null }
  | { kind: 'product'; category: ProductCategoryDto; product: ProductDto | null }
  | { kind: 'stock'; product: ProductDto }
  | null;

function badges(p: ProductDto): { label: string; tone: string }[] {
  const out: { label: string; tone: string }[] = [];
  if (!p.isActive) out.push({ label: 'Archivé', tone: 'text-muted' });
  else if (!p.isPublic) out.push({ label: 'Masqué du site', tone: 'text-gold-deep' });
  if (p.trackStock && p.isActive) {
    const free = p.stockQuantity - p.reservedQuantity;
    if (free <= 0) out.push({ label: 'Épuisé', tone: 'text-danger' });
    else if (p.lowStockThreshold > 0 && free <= p.lowStockThreshold) {
      out.push({ label: 'Stock bas', tone: 'text-gold-deep' });
    }
  }
  return out;
}

function stockLabel(p: ProductDto): string {
  if (!p.trackStock) return 'Stock non suivi';
  const reserved = p.reservedQuantity > 0 ? ` (${p.reservedQuantity} réservé)` : '';
  return `${p.stockQuantity} en stock${reserved}`;
}

/** Erreurs renvoyées par l'API, rattachées aux champs du formulaire. */
function apiFieldErrors(err: unknown): FieldErrors {
  if (!(err instanceof ApiError) || !err.details) return {};
  return Object.fromEntries(err.details.map((d) => [d.path.split('.')[0], d.message]));
}

export function ProductsView({ title, intro }: { title: string; intro: string }) {
  const { state } = useSession();
  const catalog = useApiResource<ProductCategoryDto[]>('/products/catalog');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (state.status !== 'authenticated') return null;
  const role = state.user.role;
  const canManage = hasPermission(role, 'products:manage');
  const canAdjust = hasPermission(role, 'inventory:adjust');
  const seesCost = hasPermission(role, 'products:read-cost');
  const close = () => setDialog(null);

  function done(message: string) {
    void catalog.reload();
    setNotice(message);
    close();
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.4rem] leading-tight text-ink">{title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">{intro}</p>
        </div>
        {canManage ? (
          <Button onClick={() => setDialog({ kind: 'category', category: null })}>
            Ajouter une catégorie
          </Button>
        ) : null}
      </div>

      <div className="mt-8 space-y-4">
        {notice ? <FormMessage tone="success">{notice}</FormMessage> : null}
        {catalog.error ? <FormMessage>{catalog.error}</FormMessage> : null}
      </div>

      {catalog.data === null && !catalog.error ? (
        <p className="mt-10 text-sm text-muted" aria-busy="true">
          Chargement du catalogue…
        </p>
      ) : null}

      {catalog.data?.length === 0 ? (
        <p className="mt-10 max-w-xl text-sm leading-relaxed text-cocoa">
          Aucun produit pour l’instant.{' '}
          {canManage
            ? 'Créez d’abord une catégorie (par exemple « Soins capillaires »), puis ajoutez-y vos produits avec leur prix : ils apparaîtront sur la page Produits du site.'
            : 'La direction n’a pas encore saisi le catalogue.'}
        </p>
      ) : null}

      <div className="mt-8 space-y-10">
        {catalog.data?.map((category) => (
          <section key={category.id} aria-labelledby={`categorie-${category.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-ink/80 pb-2">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 id={`categorie-${category.id}`} className="font-display text-[1.6rem] text-ink">
                  {category.name}
                </h2>
                {!category.isActive ? (
                  <span className="text-[13px] font-medium text-muted">Archivée</span>
                ) : !category.isPublic ? (
                  <span className="text-[13px] font-medium text-gold-deep">Masquée du site</span>
                ) : null}
              </div>
              {canManage ? (
                <div className="flex gap-1">
                  <Button
                    variant="quiet"
                    onClick={() => setDialog({ kind: 'category', category })}
                    aria-label={`Modifier la catégorie ${category.name}`}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="quiet"
                    onClick={() => setDialog({ kind: 'product', category, product: null })}
                    aria-label={`Ajouter un produit à ${category.name}`}
                  >
                    + Produit
                  </Button>
                </div>
              ) : null}
            </div>

            {category.products.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                Aucun produit. {canManage ? 'Une catégorie vide n’apparaît pas sur le site.' : ''}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {category.products.map((product) => (
                  <li
                    key={product.id}
                    className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1fr_8rem_10rem_auto] sm:items-center"
                  >
                    <div>
                      <p className="font-medium text-ink">
                        {product.name}
                        {badges(product).map((b) => (
                          <span key={b.label} className={`ml-2 text-[13px] font-medium ${b.tone}`}>
                            {b.label}
                          </span>
                        ))}
                      </p>
                      {product.description ? (
                        <p className="text-[13px] text-muted">{product.description}</p>
                      ) : null}
                    </div>
                    <p className="text-sm text-ink tabular-nums">
                      {formatFcfa(product.price)}
                      {seesCost && product.costPrice !== null ? (
                        <span className="block text-[12px] text-muted">
                          achat {formatFcfa(product.costPrice)}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-cocoa tabular-nums">{stockLabel(product)}</p>
                    <div className="flex gap-1 justify-self-start sm:justify-self-end">
                      {canAdjust && product.trackStock ? (
                        <Button
                          variant="quiet"
                          onClick={() => setDialog({ kind: 'stock', product })}
                          aria-label={`Mouvement de stock : ${product.name}`}
                        >
                          Stock
                        </Button>
                      ) : null}
                      {canManage ? (
                        <Button
                          variant="quiet"
                          onClick={() => setDialog({ kind: 'product', category, product })}
                          aria-label={`Modifier ${product.name}`}
                        >
                          Modifier
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <Dialog
        open={dialog?.kind === 'category'}
        title={
          dialog?.kind === 'category' && dialog.category
            ? 'Modifier la catégorie'
            : 'Nouvelle catégorie'
        }
        description="Les catégories servent de filtres sur la page Produits du site."
        onClose={close}
      >
        {dialog?.kind === 'category' ? (
          <CategoryForm
            category={dialog.category}
            onCancel={close}
            onSaved={(name, created) =>
              done(
                created ? `Catégorie « ${name} » ajoutée.` : `Catégorie « ${name} » enregistrée.`,
              )
            }
          />
        ) : null}
      </Dialog>

      <Dialog
        open={dialog?.kind === 'product'}
        title={
          dialog?.kind === 'product' && dialog.product ? 'Modifier le produit' : 'Nouveau produit'
        }
        description={dialog?.kind === 'product' ? `Catégorie : ${dialog.category.name}` : undefined}
        onClose={close}
      >
        {dialog?.kind === 'product' ? (
          <ProductForm
            category={dialog.category}
            categories={catalog.data ?? []}
            product={dialog.product}
            seesCost={seesCost}
            onCancel={close}
            onSaved={(name, created) =>
              done(created ? `Produit « ${name} » ajouté.` : `Produit « ${name} » enregistré.`)
            }
          />
        ) : null}
      </Dialog>

      <Dialog
        open={dialog?.kind === 'stock'}
        title="Mouvement de stock"
        description={
          dialog?.kind === 'stock'
            ? `${dialog.product.name} · ${dialog.product.stockQuantity} en stock`
            : undefined
        }
        onClose={close}
      >
        {dialog?.kind === 'stock' ? (
          <StockForm
            product={dialog.product}
            onCancel={close}
            onSaved={(stock) => done(`Stock de « ${dialog.product.name} » : ${stock}.`)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function FormActions({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-3 pt-1">
      <Button type="submit" pending={pending}>
        {pending ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
      <Button type="button" variant="quiet" onClick={onCancel}>
        Annuler
      </Button>
    </div>
  );
}

function CategoryForm({
  category,
  onCancel,
  onSaved,
}: {
  category: ProductCategoryDto | null;
  onCancel: () => void;
  onSaved: (name: string, created: boolean) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = productCategorySchema.safeParse({
      name: data.get('name'),
      position: Number(data.get('position') || 0),
      isPublic: data.get('isPublic') === 'on',
      isActive: data.get('isActive') === 'on',
    });
    if (!parsed.success) return setErrors(issuesToErrors(parsed.error.issues));
    setErrors({});
    setError(null);
    setPending(true);
    try {
      await api(category ? `/product-categories/${category.id}` : '/product-categories', {
        method: category ? 'PUT' : 'POST',
        body: parsed.data,
      });
      onSaved(parsed.data.name, !category);
    } catch (err) {
      setErrors(apiFieldErrors(err));
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <Field label="Nom" name="name" defaultValue={category?.name} required error={errors.name} />
      <Field
        label="Ordre d’affichage"
        name="position"
        type="number"
        inputMode="numeric"
        min={0}
        max={999}
        defaultValue={category?.position ?? 0}
        hint="Les plus petits nombres passent en premier."
        error={errors.position}
      />
      <CheckboxField
        label="Visible sur le site"
        name="isPublic"
        defaultChecked={category?.isPublic ?? true}
      />
      <CheckboxField
        label="Active"
        name="isActive"
        defaultChecked={category?.isActive ?? true}
        hint="Décochez pour archiver la catégorie sans perdre son historique."
      />
      <FormActions pending={pending} onCancel={onCancel} />
    </form>
  );
}

function ProductForm({
  category,
  categories,
  product,
  seesCost,
  onCancel,
  onSaved,
}: {
  category: ProductCategoryDto;
  categories: ProductCategoryDto[];
  product: ProductDto | null;
  seesCost: boolean;
  onCancel: () => void;
  onSaved: (name: string, created: boolean) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [trackStock, setTrackStock] = useState(product?.trackStock ?? true);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      categoryId: data.get('categoryId'),
      name: data.get('name'),
      description: data.get('description'),
      price: parseAmount(data.get('price')) ?? undefined,
      costPrice: seesCost ? parseAmount(data.get('costPrice')) : null,
      trackStock,
      lowStockThreshold: trackStock ? (parseAmount(data.get('lowStockThreshold')) ?? 0) : 0,
      position: Number(data.get('position') || 0),
      isPublic: data.get('isPublic') === 'on',
      isActive: data.get('isActive') === 'on',
    };
    const parsed = product
      ? productSchema.safeParse(values)
      : productCreateSchema.safeParse({
          ...values,
          initialStock: trackStock ? (parseAmount(data.get('initialStock')) ?? 0) : 0,
        });
    if (!parsed.success) return setErrors(issuesToErrors(parsed.error.issues));
    setErrors({});
    setError(null);
    setPending(true);
    try {
      await api(product ? `/products/${product.id}` : '/products', {
        method: product ? 'PUT' : 'POST',
        body: parsed.data,
      });
      onSaved(parsed.data.name, !product);
    } catch (err) {
      setErrors(apiFieldErrors(err));
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <Field label="Nom" name="name" defaultValue={product?.name} required error={errors.name} />
      <TextAreaField
        label="Description courte (facultatif)"
        name="description"
        rows={2}
        defaultValue={product?.description ?? ''}
        error={errors.description}
      />
      <SelectField
        label="Catégorie"
        name="categoryId"
        defaultValue={product?.categoryId ?? category.id}
        error={errors.categoryId}
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Prix de vente (FCFA)"
          name="price"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={product?.price ?? ''}
          required
          error={errors.price}
        />
        {seesCost ? (
          <Field
            label="Prix d’achat (facultatif)"
            name="costPrice"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={product?.costPrice ?? ''}
            hint="Visible par la direction uniquement."
            error={errors.costPrice}
          />
        ) : null}
      </div>
      <CheckboxField
        label="Suivre le stock"
        name="trackStock"
        checked={trackStock}
        onChange={(e) => setTrackStock(e.target.checked)}
        hint="Le site indique « épuisé » quand il n’en reste plus. Décochez pour un produit toujours disponible."
      />
      {trackStock ? (
        <div className="grid gap-5 sm:grid-cols-2">
          {product ? (
            <p className="text-sm text-cocoa sm:col-span-1">
              Stock actuel : {product.stockQuantity}. Il se modifie par un mouvement de stock
              (bouton « Stock »).
            </p>
          ) : (
            <Field
              label="Stock de départ"
              name="initialStock"
              inputMode="numeric"
              autoComplete="off"
              defaultValue={0}
              hint="Quantité comptée en rayon aujourd’hui."
              error={errors.initialStock}
            />
          )}
          <Field
            label="Alerte stock bas"
            name="lowStockThreshold"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={product?.lowStockThreshold ?? 0}
            hint="0 : pas d’alerte."
            error={errors.lowStockThreshold}
          />
        </div>
      ) : null}
      <Field
        label="Ordre d’affichage"
        name="position"
        type="number"
        inputMode="numeric"
        min={0}
        max={999}
        defaultValue={product?.position ?? 0}
        error={errors.position}
      />
      <CheckboxField
        label="Visible sur le site"
        name="isPublic"
        defaultChecked={product?.isPublic ?? true}
      />
      <CheckboxField
        label="Actif"
        name="isActive"
        defaultChecked={product?.isActive ?? true}
        hint="Décochez quand le salon ne le vend plus : l’historique est conservé."
      />
      <FormActions pending={pending} onCancel={onCancel} />
    </form>
  );
}

const STOCK_HINTS: Record<StockEntryType, { label: string; hint: string }> = {
  PURCHASE: { label: 'Quantité reçue', hint: 'Ajoutée au stock actuel.' },
  LOSS: { label: 'Quantité perdue', hint: 'Retirée du stock actuel.' },
  ADJUSTMENT: { label: 'Stock compté', hint: 'Remplace le stock enregistré ; l’écart est tracé.' },
};

function StockForm({
  product,
  onCancel,
  onSaved,
}: {
  product: ProductDto;
  onCancel: () => void;
  onSaved: (stock: number) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [type, setType] = useState<StockEntryType>('PURCHASE');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = stockEntrySchema.safeParse({
      type,
      quantity: parseAmount(data.get('quantity')) ?? undefined,
      reason: data.get('reason'),
    });
    if (!parsed.success) return setErrors(issuesToErrors(parsed.error.issues));
    setErrors({});
    setError(null);
    setPending(true);
    try {
      const updated = await api<ProductDto>(`/products/${product.id}/stock-movements`, {
        method: 'POST',
        body: parsed.data,
      });
      onSaved(updated.stockQuantity);
    } catch (err) {
      setErrors(apiFieldErrors(err));
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setPending(false);
    }
  }

  const copy = STOCK_HINTS[type];
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <SelectField
        label="Type de mouvement"
        name="type"
        value={type}
        onChange={(e) => setType(e.target.value as StockEntryType)}
      >
        {STOCK_ENTRY_TYPES.map((t) => (
          <option key={t} value={t}>
            {STOCK_ENTRY_LABELS[t]}
          </option>
        ))}
      </SelectField>
      <Field
        key={type}
        label={copy.label}
        name="quantity"
        inputMode="numeric"
        autoComplete="off"
        required
        hint={copy.hint}
        error={errors.quantity}
      />
      <Field
        label={type === 'PURCHASE' ? 'Note (facultatif)' : 'Motif'}
        name="reason"
        autoComplete="off"
        required={type !== 'PURCHASE'}
        error={errors.reason}
      />
      <FormActions pending={pending} onCancel={onCancel} />
    </form>
  );
}
