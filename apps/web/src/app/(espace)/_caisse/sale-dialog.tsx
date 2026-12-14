'use client';

import type {
  PaymentMethodDto,
  ProductCategoryDto,
  SaleDto,
  ServiceCategoryDto,
  ServiceDto,
  TodayAppointmentDto,
} from '@caprice/types';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, CheckboxField, Field, FormMessage, SelectField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatFcfa } from '@/lib/service-format';
import { useApiResource } from '@/lib/use-api-resource';
import { AmountField, MethodFields, NoMethods, toAmount } from './payment-dialogs';

type Line =
  | { key: number; type: 'SERVICE'; serviceId: string; label: string; unitPrice: string }
  | {
      key: number;
      type: 'PRODUCT';
      productId: string;
      label: string;
      unitPrice: number;
      quantity: string;
      stock: number | null;
    };

/** Prix proposé pour une prestation : le tarif fixe ou « à partir de » ; sinon à saisir. */
const suggestedPrice = (s: Pick<ServiceDto, 'priceType' | 'price'>) =>
  s.price !== null && (s.priceType === 'FIXED' || s.priceType === 'FROM') ? String(s.price) : '';

const lineTotal = (l: Line) =>
  l.type === 'SERVICE'
    ? toAmount(l.unitPrice) || 0
    : l.unitPrice * (Number.parseInt(l.quantity, 10) || 0);

let nextKey = 1;

/**
 * Ticket de caisse : prestations (prix réellement facturé) et produits (prix du catalogue,
 * stock décrémenté), remise éventuelle, premier encaissement facultatif. Depuis un rendez-vous,
 * la cliente et les prestations sont reprises et les acomptes déjà versés sont déduits.
 */
export function SaleDialog({
  appointment,
  methods,
  owner,
  onClose,
  onCreated,
}: {
  appointment?: TodayAppointmentDto;
  methods: PaymentMethodDto[];
  owner: boolean;
  onClose: () => void;
  onCreated: (sale: SaleDto) => void;
}) {
  const services = useApiResource<ServiceCategoryDto[]>('/services/catalog');
  const products = useApiResource<ProductCategoryDto[]>('/products/catalog');
  const [lines, setLines] = useState<Line[]>(() =>
    (appointment?.services ?? []).map((s) => ({
      key: nextKey++,
      type: 'SERVICE',
      serviceId: s.id,
      label: s.name,
      unitPrice: s.price !== null ? String(s.price) : '',
    })),
  );
  const [discount, setDiscount] = useState('');
  const [note, setNote] = useState('');
  const [payNow, setPayNow] = useState(methods.length > 0);
  const [method, setMethod] = useState({ methodId: methods[0]?.id ?? '', reference: '' });
  const [amount, setAmount] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  const serviceGroups = (services.data ?? [])
    .filter((c) => c.isActive)
    .map((c) => ({ ...c, services: c.services.filter((s) => s.isActive) }))
    .filter((c) => c.services.length > 0);
  const productGroups = (products.data ?? [])
    .filter((c) => c.isActive)
    .map((c) => ({ ...c, products: c.products.filter((p) => p.isActive) }))
    .filter((c) => c.products.length > 0);

  const subtotal = lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const discountValue = toAmount(discount) || 0;
  const total = Math.max(0, subtotal - discountValue);
  const deposits = appointment?.depositPaid ?? 0;
  const due = Math.max(0, total - deposits);
  const amountValue = amount ?? (due > 0 ? String(due) : '');

  function addService(id: string) {
    const service = serviceGroups.flatMap((c) => c.services).find((s) => s.id === id);
    if (!service) return;
    setLines([
      ...lines,
      {
        key: nextKey++,
        type: 'SERVICE',
        serviceId: id,
        label: service.name,
        unitPrice: suggestedPrice(service),
      },
    ]);
  }

  function addProduct(id: string) {
    const product = productGroups.flatMap((c) => c.products).find((p) => p.id === id);
    if (!product) return;
    const existing = lines.find((l) => l.type === 'PRODUCT' && l.productId === id);
    if (existing && existing.type === 'PRODUCT') {
      update(existing.key, { quantity: String((Number.parseInt(existing.quantity, 10) || 0) + 1) });
      return;
    }
    setLines([
      ...lines,
      {
        key: nextKey++,
        type: 'PRODUCT',
        productId: id,
        label: product.name,
        unitPrice: product.price,
        quantity: '1',
        stock: product.trackStock ? product.stockQuantity : null,
      },
    ]);
  }

  function update(key: number, patch: Partial<{ unitPrice: string; quantity: string }>) {
    setLines(lines.map((l) => (l.key === key ? ({ ...l, ...patch } as Line) : l)));
  }

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const sale = await api<SaleDto>('/sales', {
        method: 'POST',
        body: {
          appointmentId: appointment?.id ?? null,
          items: lines.map((l) =>
            l.type === 'SERVICE'
              ? { type: 'SERVICE', serviceId: l.serviceId, unitPrice: toAmount(l.unitPrice) }
              : { type: 'PRODUCT', productId: l.productId, quantity: Number(l.quantity) },
          ),
          discount: discountValue,
          note: note || null,
          payment:
            payNow && due > 0
              ? {
                  methodId: method.methodId,
                  amount: toAmount(amountValue),
                  externalReference: method.reference || null,
                }
              : null,
        },
      });
      onCreated(sale);
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Enregistrement impossible.'),
      );
    } finally {
      setPending(false);
    }
  }

  const customer = appointment
    ? [appointment.customer.firstName, appointment.customer.lastName].filter(Boolean).join(' ')
    : null;
  const lineError = (i: number) =>
    error?.fieldError(`items.${i}.unitPrice`) ??
    error?.fieldError(`items.${i}.quantity`) ??
    error?.fieldError(`items.${i}.serviceId`) ??
    error?.fieldError(`items.${i}.productId`);
  const shownPaths = new Set(['discount', 'payment.amount', 'payment.methodId', 'items']);
  const otherErrors =
    error?.details?.filter((d) => !shownPaths.has(d.path) && !d.path.startsWith('items.')) ?? [];

  return (
    <Dialog
      open
      wide
      title={appointment ? `Encaisser ${appointment.reference}` : 'Nouveau ticket'}
      description={
        appointment
          ? `${customer} · ${appointment.subject}. Indiquez le prix réellement facturé.`
          : 'Vente au salon : prestations et produits. Le stock des produits est mis à jour.'
      }
      onClose={onClose}
    >
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Ajouter une prestation"
            value=""
            onChange={(e) => addService(e.target.value)}
            hint={
              services.data && serviceGroups.length === 0
                ? 'Aucune prestation au catalogue.'
                : undefined
            }
          >
            <option value="">Choisir…</option>
            {serviceGroups.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {c.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
          <SelectField
            label="Ajouter un produit"
            value=""
            onChange={(e) => addProduct(e.target.value)}
            hint={
              products.data && productGroups.length === 0
                ? 'Aucun produit au catalogue.'
                : undefined
            }
          >
            <option value="">Choisir…</option>
            {productGroups.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {c.products.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.trackStock && p.stockQuantity <= 0}>
                    {p.name} · {formatFcfa(p.price)}
                    {p.trackStock ? ` · ${p.stockQuantity} en stock` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
        </div>

        {lines.length === 0 ? (
          <p className="rounded-[3px] border border-dashed border-line px-4 py-5 text-center text-[14px] text-muted">
            {error?.fieldError('items') ?? 'Ajoutez au moins une prestation ou un produit.'}
          </p>
        ) : (
          <ul className="divide-y divide-line/70 rounded-[3px] border border-line bg-white/60">
            {lines.map((l, i) => (
              <li
                key={l.key}
                className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[1fr_8.5rem_6.5rem_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-medium text-ink">{l.label}</p>
                  <p className="text-[12.5px] text-muted">
                    {l.type === 'SERVICE'
                      ? 'Prestation'
                      : `Produit · ${formatFcfa(l.unitPrice)} l’unité${
                          l.stock !== null ? ` · ${l.stock} en stock` : ''
                        }`}
                  </p>
                  {lineError(i) ? (
                    <p className="mt-1 text-[12.5px] text-danger">{lineError(i)}</p>
                  ) : null}
                </div>
                {l.type === 'SERVICE' ? (
                  <label className="col-span-2 flex items-center gap-2 text-[13px] text-cocoa sm:col-span-1">
                    <span className="whitespace-nowrap sm:sr-only">Prix facturé</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      required
                      aria-label={`Prix facturé : ${l.label}`}
                      value={l.unitPrice}
                      onChange={(e) => update(l.key, { unitPrice: e.target.value })}
                      className="h-10 w-full rounded-[3px] border border-line bg-white px-2.5 text-right text-[14.5px] text-ink tabular-nums"
                    />
                  </label>
                ) : (
                  <label className="col-span-2 flex items-center gap-2 text-[13px] text-cocoa sm:col-span-1">
                    <span className="whitespace-nowrap sm:sr-only">Quantité</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={l.stock ?? 999}
                      step={1}
                      required
                      aria-label={`Quantité : ${l.label}`}
                      value={l.quantity}
                      onChange={(e) => update(l.key, { quantity: e.target.value })}
                      className="h-10 w-full rounded-[3px] border border-line bg-white px-2.5 text-right text-[14.5px] text-ink tabular-nums"
                    />
                  </label>
                )}
                <span className="hidden text-right text-[14.5px] font-semibold text-ink tabular-nums sm:block">
                  {formatFcfa(lineTotal(l))}
                </span>
                <button
                  type="button"
                  onClick={() => setLines(lines.filter((x) => x.key !== l.key))}
                  aria-label={`Retirer ${l.label}`}
                  className="row-start-1 col-start-2 justify-self-end text-[13px] text-cocoa underline-offset-4 hover:text-danger hover:underline sm:col-start-auto sm:row-start-auto"
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-4">
            <Field
              label="Remise (FCFA, facultatif)"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              hint={owner ? undefined : 'Dans la limite fixée par la direction.'}
              error={error?.fieldError('discount')}
            />
            <Field
              label="Note (facultatif)"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              error={error?.fieldError('note')}
            />
          </div>
          <dl className="self-start rounded-[3px] bg-sand/60 px-4 py-4 text-[14px]">
            <div className="flex justify-between gap-3 text-cocoa">
              <dt>Sous-total</dt>
              <dd className="tabular-nums">{formatFcfa(subtotal)}</dd>
            </div>
            {discountValue > 0 ? (
              <div className="mt-1 flex justify-between gap-3 text-cocoa">
                <dt>Remise</dt>
                <dd className="tabular-nums">− {formatFcfa(discountValue)}</dd>
              </div>
            ) : null}
            <div className="mt-2 flex justify-between gap-3 border-t border-line pt-2 font-semibold text-ink">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatFcfa(total)}</dd>
            </div>
            {deposits > 0 ? (
              <>
                <div className="mt-1 flex justify-between gap-3 text-cocoa">
                  <dt>Acomptes versés</dt>
                  <dd className="tabular-nums">− {formatFcfa(deposits)}</dd>
                </div>
                <div className="mt-1 flex justify-between gap-3 font-semibold text-ink">
                  <dt>Reste à payer</dt>
                  <dd className="tabular-nums">{formatFcfa(due)}</dd>
                </div>
              </>
            ) : null}
          </dl>
        </div>

        <fieldset className="space-y-4 border-t border-line pt-5">
          <legend className="sr-only">Encaissement</legend>
          {methods.length === 0 ? (
            <NoMethods owner={owner} />
          ) : due > 0 ? (
            <>
              <CheckboxField
                label="Encaisser maintenant"
                hint="Décochez pour un paiement plus tard : le ticket reste « à payer »."
                checked={payNow}
                onChange={(e) => setPayNow(e.target.checked)}
              />
              {payNow ? (
                <>
                  <AmountField
                    label="Montant reçu (FCFA)"
                    value={amountValue}
                    onChange={setAmount}
                    hint="Un montant inférieur au total enregistre un paiement partiel."
                    error={error?.fieldError('payment.amount')}
                  />
                  <MethodFields
                    methods={methods}
                    methodId={method.methodId}
                    reference={method.reference}
                    onChange={setMethod}
                    error={error}
                    prefix="payment."
                  />
                </>
              ) : null}
            </>
          ) : lines.length > 0 ? (
            <p className="text-[14px] text-cocoa">Rien à encaisser : le total est déjà couvert.</p>
          ) : null}
        </fieldset>

        {error && (!error.details?.length || otherErrors.length > 0) ? (
          <FormMessage>
            {otherErrors.length > 0 ? otherErrors.map((d) => d.message).join(' ') : error.message}
          </FormMessage>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" pending={pending} disabled={lines.length === 0}>
            Enregistrer le ticket
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
