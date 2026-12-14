'use client';

import type { OrderRequestResultDto, PublicProductDto } from '@caprice/types';
import { orderRequestSchema } from '@caprice/validation';
import { type FormEvent, useRef, useState } from 'react';
import { WhatsAppIcon } from '@/components/brand/icons';
import { Field, FormMessage, TextAreaField } from '@/components/ui/form';
import { ApiError, api } from '@/lib/api';
import { formatFcfa } from '@/lib/service-format';
import { pillClasses } from '../_components/booking-button';
import { QuantityStepper } from './quantity-stepper';

/** Livraison telle que le salon l'a réglée dans ses paramètres (désactivée par défaut). */
export interface DeliveryOption {
  enabled: boolean;
  /** Frais saisis par le salon ; `null` : à convenir avec le salon. */
  fee: number | null;
}

type Errors = Partial<Record<string, string>>;

/**
 * Récapitulatif du panier et coordonnées. La commande est enregistrée par le salon (référence),
 * puis la cliente l'envoie sur WhatsApp. Elle n'est confirmée qu'après réponse du salon.
 */
export function CheckoutForm({
  lines,
  subtotal,
  delivery,
  onQuantity,
  onOrdered,
  onClose,
}: {
  lines: { product: PublicProductDto; quantity: number }[];
  subtotal: number;
  delivery: DeliveryOption;
  onQuantity: (productId: string, quantity: number) => void;
  onOrdered: () => void;
  onClose: () => void;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [method, setMethod] = useState<'PICKUP' | 'DELIVERY'>('PICKUP');
  const [result, setResult] = useState<OrderRequestResultDto | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const payload = {
      firstName: String(data.get('firstName') ?? ''),
      lastName: String(data.get('lastName') ?? ''),
      phone: String(data.get('phone') ?? ''),
      items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      fulfillmentMethod: method,
      deliveryAddress: method === 'DELIVERY' ? String(data.get('deliveryAddress') ?? '') : '',
      note: String(data.get('note') ?? ''),
      website: String(data.get('website') ?? ''),
    };

    setFailure(null);
    const parsed = orderRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await api<OrderRequestResultDto>('/public/orders', {
        method: 'POST',
        body: payload,
      });
      setResult(res);
      onOrdered();
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VALIDATION_ERROR' && error.details) {
        setErrors(Object.fromEntries(error.details.map((d) => [d.path.split('.')[0], d.message])));
      } else if (error instanceof ApiError && error.status === 409) {
        setFailure(error.message);
      } else if (error instanceof ApiError && error.status === 429) {
        setFailure('Trop de commandes envoyées. Réessayez dans quelques minutes.');
      } else {
        setFailure(
          'La commande n’a pas pu être envoyée. Vérifiez votre connexion, puis réessayez.',
        );
      }
    } finally {
      setPending(false);
    }
  }

  if (result) {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className="text-center outline-none">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-gold-deep uppercase">
          Commande enregistrée
        </p>
        <p className="mt-3 font-display text-[1.7rem] leading-tight text-ink">
          Référence {result.reference}
        </p>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-cocoa">
          Total des articles : {formatFcfa(result.subtotal)}. Le salon vous confirme la
          disponibilité et le retrait{delivery.enabled ? ' ou la livraison' : ''} avant tout
          paiement.
        </p>
        {result.whatsappUrl ? (
          <a
            href={result.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${pillClasses('gold')} mt-6`}
          >
            <WhatsAppIcon className="text-lg" />
            Envoyer sur WhatsApp
          </a>
        ) : null}
        <div className="mt-4">
          <button
            type="button"
            onClick={onClose}
            className="text-[14px] font-medium text-cocoa underline-offset-4 hover:text-ink hover:underline"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div>
        <p className="text-[15px] text-cocoa">Votre panier est vide.</p>
        <button type="button" onClick={onClose} className={`${pillClasses('soft')} mt-5`}>
          Voir les produits
        </button>
      </div>
    );
  }

  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {lines.map((l) => (
          <li key={l.product.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-medium text-ink">{l.product.name}</p>
              <p className="text-[13px] text-cocoa tabular-nums">
                {formatFcfa(l.product.price)} × {l.quantity} ={' '}
                <span className="font-semibold text-ink">
                  {formatFcfa(l.product.price * l.quantity)}
                </span>
              </p>
            </div>
            <QuantityStepper
              compact
              name={l.product.name}
              quantity={l.quantity}
              onChange={(q) => onQuantity(l.product.id, q)}
            />
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-baseline justify-between text-ink">
        <span className="text-[14px]">Total des articles</span>
        <span className="text-[18px] font-semibold tabular-nums">{formatFcfa(subtotal)}</span>
      </p>

      <form noValidate onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field
          name="firstName"
          label="Prénom"
          autoComplete="given-name"
          required
          error={errors.firstName}
        />
        <Field
          name="lastName"
          label="Nom (facultatif)"
          autoComplete="family-name"
          error={errors.lastName}
        />
        <Field
          name="phone"
          label="Téléphone (WhatsApp de préférence)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          placeholder="07 00 00 00 00"
          error={errors.phone}
          className="sm:col-span-2"
        />

        {delivery.enabled ? (
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Remise</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {(
                [
                  ['PICKUP', 'Retrait au salon', null],
                  [
                    'DELIVERY',
                    'Livraison',
                    delivery.fee === null ? 'frais à convenir' : `+ ${formatFcfa(delivery.fee)}`,
                  ],
                ] as const
              ).map(([value, label, extra]) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-3 rounded-[10px] border border-line bg-white/60 px-3.5 py-3 text-[14.5px] text-ink has-[:checked]:border-gold-deep"
                >
                  <input
                    type="radio"
                    name="fulfillmentMethod"
                    value={value}
                    checked={method === value}
                    onChange={() => setMethod(value)}
                    className="accent-[var(--color-gold-deep)]"
                  />
                  <span>
                    {label}
                    {extra ? <span className="block text-[12.5px] text-cocoa">{extra}</span> : null}
                  </span>
                </label>
              ))}
            </div>
            {errors.fulfillmentMethod ? (
              <p className="mt-1.5 text-[13px] text-danger">{errors.fulfillmentMethod}</p>
            ) : null}
          </fieldset>
        ) : (
          <p className="text-[13.5px] text-cocoa sm:col-span-2">Retrait au salon.</p>
        )}

        {method === 'DELIVERY' ? (
          <Field
            name="deliveryAddress"
            label="Adresse de livraison"
            autoComplete="street-address"
            required
            error={errors.deliveryAddress}
            className="sm:col-span-2"
          />
        ) : null}

        <TextAreaField
          name="note"
          label="Précision (facultatif)"
          rows={2}
          maxLength={500}
          error={errors.note}
          className="sm:col-span-2"
        />
        {/* Champ piège invisible pour les robots : une personne ne le voit ni ne le remplit. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Site web
            <input name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="grid gap-3 sm:col-span-2">
          {failure ? <FormMessage>{failure}</FormMessage> : null}
          {errors.items ? <FormMessage>{errors.items}</FormMessage> : null}
          <p className="text-[13px] leading-snug text-muted">
            Votre commande est enregistrée par le salon, qui vous confirme la disponibilité avant
            tout paiement. Vos coordonnées servent uniquement à vous recontacter à son sujet.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending || undefined}
              className={`${pillClasses('gold')} disabled:cursor-wait disabled:opacity-70`}
            >
              {pending ? 'Envoi…' : 'Envoyer ma commande'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-[14px] font-medium text-cocoa underline-offset-4 hover:text-ink hover:underline"
            >
              Continuer mes achats
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
