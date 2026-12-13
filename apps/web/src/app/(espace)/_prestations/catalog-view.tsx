'use client';

import {
  hasPermission,
  PRICE_TYPE_LABELS,
  PRICE_TYPES,
  type PriceType,
  type ServiceCategoryDto,
  type ServiceDto,
} from '@caprice/types';
import { serviceCategorySchema, serviceSchema } from '@caprice/validation';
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
import { formatDuration, formatServicePrice } from '@/lib/service-format';
import { useSession } from '@/lib/session';
import { useApiResource } from '@/lib/use-api-resource';

type DialogState =
  | { kind: 'category'; category: ServiceCategoryDto | null }
  | { kind: 'service'; category: ServiceCategoryDto; service: ServiceDto | null }
  | null;

type Errors = Record<string, string | undefined>;

function issuesToErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Errors {
  const next: Errors = {};
  for (const issue of issues) next[String(issue.path[0])] ??= issue.message;
  return next;
}

/** Montant saisi librement (« 15 000 », « 15000 ») ; vide → null. */
function parseAmount(raw: FormDataEntryValue | null): number | null {
  const digits = String(raw ?? '').replace(/[\s  ]/g, '');
  if (digits === '') return null;
  return Number(digits.replace(',', '.'));
}

function visibility(item: { isActive: boolean; isPublic: boolean }): {
  label: string;
  tone: string;
} | null {
  if (!item.isActive) return { label: 'Archivée', tone: 'text-muted' };
  if (!item.isPublic) return { label: 'Masquée du site', tone: 'text-gold-deep' };
  return null;
}

export function CatalogView({ title, intro }: { title: string; intro: string }) {
  const { state } = useSession();
  const catalog = useApiResource<ServiceCategoryDto[]>('/services/catalog');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (state.status !== 'authenticated') return null;
  const canManage = hasPermission(state.user.role, 'services:manage');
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
            Ajouter une famille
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

      <div className="mt-8 space-y-10">
        {catalog.data?.map((category) => {
          const status = visibility(category);
          return (
            <section key={category.id} aria-labelledby={`famille-${category.id}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-ink/80 pb-2">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <h2 id={`famille-${category.id}`} className="font-display text-[1.6rem] text-ink">
                    {category.name}
                  </h2>
                  {status ? (
                    <span className={`text-[13px] font-medium ${status.tone}`}>{status.label}</span>
                  ) : null}
                </div>
                {canManage ? (
                  <div className="flex gap-1">
                    <Button
                      variant="quiet"
                      onClick={() => setDialog({ kind: 'category', category })}
                      aria-label={`Modifier la famille ${category.name}`}
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => setDialog({ kind: 'service', category, service: null })}
                      aria-label={`Ajouter une prestation à ${category.name}`}
                    >
                      + Prestation
                    </Button>
                  </div>
                ) : null}
              </div>
              {category.description ? (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cocoa">
                  {category.description}
                </p>
              ) : null}

              {category.services.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  Aucune prestation.{' '}
                  {canManage
                    ? 'Tant qu’il n’y en a pas, le site présente la famille sans tarif ni durée.'
                    : ''}
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {category.services.map((service) => {
                    const s = visibility(service);
                    return (
                      <li
                        key={service.id}
                        className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center"
                      >
                        <div>
                          <p className="font-medium text-ink">
                            {service.name}
                            {s ? (
                              <span className={`ml-2 text-[13px] font-medium ${s.tone}`}>
                                {s.label}
                              </span>
                            ) : null}
                          </p>
                          {service.shortDescription ? (
                            <p className="text-[13px] text-muted">{service.shortDescription}</p>
                          ) : null}
                        </div>
                        <p className="text-sm text-ink tabular-nums">
                          {formatServicePrice(service) ?? '—'}
                        </p>
                        <p className="text-sm text-cocoa">
                          {formatDuration(service.durationMinutes)}
                        </p>
                        {canManage ? (
                          <Button
                            variant="quiet"
                            className="justify-self-start sm:justify-self-end"
                            onClick={() => setDialog({ kind: 'service', category, service })}
                            aria-label={`Modifier ${service.name}`}
                          >
                            Modifier
                          </Button>
                        ) : (
                          <span />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <Dialog
        open={dialog?.kind === 'category'}
        title={
          dialog?.kind === 'category' && dialog.category
            ? 'Modifier la famille'
            : 'Nouvelle famille'
        }
        description="Une famille regroupe des prestations, comme sur le site (Tresses afro, Onglerie…)."
        onClose={close}
      >
        {dialog?.kind === 'category' ? (
          <CategoryForm
            category={dialog.category}
            onCancel={close}
            onSaved={(name, created) =>
              done(created ? `Famille « ${name} » ajoutée.` : `Famille « ${name} » enregistrée.`)
            }
          />
        ) : null}
      </Dialog>

      <Dialog
        open={dialog?.kind === 'service'}
        title={
          dialog?.kind === 'service' && dialog.service
            ? 'Modifier la prestation'
            : 'Nouvelle prestation'
        }
        description={dialog?.kind === 'service' ? `Famille : ${dialog.category.name}` : undefined}
        onClose={close}
      >
        {dialog?.kind === 'service' ? (
          <ServiceForm
            category={dialog.category}
            categories={catalog.data ?? []}
            service={dialog.service}
            onCancel={close}
            onSaved={(name, created) =>
              done(
                created ? `Prestation « ${name} » ajoutée.` : `Prestation « ${name} » enregistrée.`,
              )
            }
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function CategoryForm({
  category,
  onCancel,
  onSaved,
}: {
  category: ServiceCategoryDto | null;
  onCancel: () => void;
  onSaved: (name: string, created: boolean) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = serviceCategorySchema.safeParse({
      name: data.get('name'),
      description: data.get('description'),
      position: Number(data.get('position') || 0),
      isPublic: data.get('isPublic') === 'on',
      isActive: data.get('isActive') === 'on',
    });
    if (!parsed.success) return setErrors(issuesToErrors(parsed.error.issues));
    setErrors({});
    setError(null);
    setPending(true);
    try {
      await api(category ? `/service-categories/${category.id}` : '/service-categories', {
        method: category ? 'PUT' : 'POST',
        body: parsed.data,
      });
      onSaved(parsed.data.name, !category);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <Field label="Nom" name="name" defaultValue={category?.name} required error={errors.name} />
      <TextAreaField
        label="Description (facultatif)"
        name="description"
        defaultValue={category?.description ?? ''}
        hint="Affichée sur la carte de la famille, page Prestations."
        error={errors.description}
      />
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
        hint="Décochez pour archiver la famille sans perdre son historique."
      />
      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" pending={pending}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}

const PRICE_LABELS: Record<PriceType, { price: string; max?: string }> = {
  FIXED: { price: 'Prix (FCFA)' },
  FROM: { price: 'Prix de départ (FCFA)' },
  RANGE: { price: 'Prix minimum (FCFA)', max: 'Prix maximum (FCFA)' },
  ON_QUOTE: { price: '' },
};

function ServiceForm({
  category,
  categories,
  service,
  onCancel,
  onSaved,
}: {
  category: ServiceCategoryDto;
  categories: ServiceCategoryDto[];
  service: ServiceDto | null;
  onCancel: () => void;
  onSaved: (name: string, created: boolean) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [priceType, setPriceType] = useState<PriceType>(service?.priceType ?? 'FIXED');
  const [duration, setDuration] = useState(String(service?.durationMinutes ?? ''));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = serviceSchema.safeParse({
      categoryId: data.get('categoryId'),
      name: data.get('name'),
      shortDescription: data.get('shortDescription'),
      priceType,
      price: priceType === 'ON_QUOTE' ? null : parseAmount(data.get('price')),
      priceMax: priceType === 'RANGE' ? parseAmount(data.get('priceMax')) : null,
      durationMinutes: duration === '' ? undefined : Number(duration),
      position: Number(data.get('position') || 0),
      isPublic: data.get('isPublic') === 'on',
      isActive: data.get('isActive') === 'on',
    });
    if (!parsed.success) return setErrors(issuesToErrors(parsed.error.issues));
    setErrors({});
    setError(null);
    setPending(true);
    try {
      await api(service ? `/services/${service.id}` : '/services', {
        method: service ? 'PUT' : 'POST',
        body: parsed.data,
      });
      onSaved(parsed.data.name, !service);
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.path.split('.')[0], d.message])));
      }
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setPending(false);
    }
  }

  const minutes = Number(duration);
  const labels = PRICE_LABELS[priceType];

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <Field label="Nom" name="name" defaultValue={service?.name} required error={errors.name} />
      <TextAreaField
        label="Description courte (facultatif)"
        name="shortDescription"
        rows={2}
        defaultValue={service?.shortDescription ?? ''}
        error={errors.shortDescription}
      />
      <SelectField
        label="Famille"
        name="categoryId"
        defaultValue={service?.categoryId ?? category.id}
        error={errors.categoryId}
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Tarif"
        name="priceType"
        value={priceType}
        onChange={(e) => setPriceType(e.target.value as PriceType)}
        error={errors.priceType}
      >
        {PRICE_TYPES.map((t) => (
          <option key={t} value={t}>
            {PRICE_TYPE_LABELS[t]}
          </option>
        ))}
      </SelectField>
      {priceType !== 'ON_QUOTE' ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            key={`price-${priceType}`}
            label={labels.price}
            name="price"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={service?.price ?? ''}
            required
            error={errors.price}
          />
          {labels.max ? (
            <Field
              label={labels.max}
              name="priceMax"
              inputMode="numeric"
              autoComplete="off"
              defaultValue={service?.priceMax ?? ''}
              required
              error={errors.priceMax}
            />
          ) : null}
        </div>
      ) : null}
      <Field
        label="Durée (minutes)"
        name="durationMinutes"
        type="number"
        inputMode="numeric"
        min={5}
        max={720}
        step={5}
        value={duration}
        onChange={(e) => setDuration(e.target.value)}
        required
        hint={
          Number.isInteger(minutes) && minutes >= 5
            ? `Soit ${formatDuration(minutes)}. Sert aussi à bloquer le planning.`
            : 'Exemple : 90 pour 1 h 30. Sert aussi à bloquer le planning.'
        }
        error={errors.durationMinutes}
      />
      <Field
        label="Ordre d’affichage"
        name="position"
        type="number"
        inputMode="numeric"
        min={0}
        max={999}
        defaultValue={service?.position ?? 0}
        error={errors.position}
      />
      <CheckboxField
        label="Visible sur le site"
        name="isPublic"
        defaultChecked={service?.isPublic ?? true}
      />
      <CheckboxField
        label="Active"
        name="isActive"
        defaultChecked={service?.isActive ?? true}
        hint="Décochez quand le salon ne la propose plus : l’historique est conservé."
      />
      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" pending={pending}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
