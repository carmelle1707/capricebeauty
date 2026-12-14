'use client';

import type { OrderSummaryDto } from '@caprice/types';
import { FormMessage } from '@/components/ui/form';
import { formatPhone } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { whatsappHref } from '@/lib/site';
import { useApiResource } from '@/lib/use-api-resource';

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Abidjan',
});

/**
 * Commandes reçues du site, en attente. Confirmation, préparation et remise (avec réservation
 * puis sortie du stock) se feront dans l'espace réception ; ici, la réception voit quoi traiter.
 */
export function OrdersView() {
  const orders = useApiResource<OrderSummaryDto[]>('/orders');

  return (
    <div>
      <div className="max-w-xl">
        <h1 className="font-display text-[2.4rem] leading-tight text-ink">Commandes reçues</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
          Commandes envoyées depuis le site, les plus récentes en premier. Les prix sont ceux du
          catalogue au moment de la commande ; le stock n’est pas encore réservé.
        </p>
      </div>

      <div className="mt-8">
        {orders.error ? <FormMessage>{orders.error}</FormMessage> : null}
        {orders.data === null && !orders.error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement des commandes…
          </p>
        ) : null}
        {orders.data?.length === 0 ? (
          <p className="rounded-[3px] border border-line bg-white/60 px-5 py-6 text-[15px] text-cocoa">
            Aucune commande en attente.
          </p>
        ) : null}
      </div>

      {orders.data && orders.data.length > 0 ? (
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {orders.data.map((o) => {
            const name = [o.customer.firstName, o.customer.lastName].filter(Boolean).join(' ');
            return (
              <li key={o.id} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-[16px] font-semibold text-ink">{name}</span>
                    <span className="text-[13px] text-muted tabular-nums">
                      {o.reference} · reçue le {dateTime.format(new Date(o.createdAt))}
                    </span>
                  </p>
                  <ul className="mt-2 space-y-0.5 text-[15px] text-ink">
                    {o.items.map((item) => (
                      <li key={item.name} className="flex max-w-md justify-between gap-6">
                        <span>
                          {item.quantity} × {item.name}
                        </span>
                        <span className="tabular-nums text-cocoa">{formatFcfa(item.total)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[14px] text-cocoa">
                    Total articles :{' '}
                    <span className="font-semibold text-ink tabular-nums">
                      {formatFcfa(o.subtotal)}
                    </span>
                    {' · '}
                    {o.fulfillmentMethod === 'DELIVERY'
                      ? `Livraison : ${o.deliveryAddress ?? '—'}${
                          o.deliveryFee > 0 ? ` (+ ${formatFcfa(o.deliveryFee)})` : ''
                        }`
                      : 'Retrait au salon'}
                  </p>
                  {o.note ? (
                    <p className="mt-2 max-w-2xl border-l-2 border-gold-line/60 pl-3 text-[14px] leading-relaxed text-cocoa">
                      {o.note}
                    </p>
                  ) : null}
                </div>
                {o.customer.phoneE164 ? (
                  <div className="flex flex-wrap items-start gap-x-4 gap-y-1 text-[14px] md:flex-col md:items-end">
                    <a
                      href={`tel:${o.customer.phoneE164}`}
                      className="font-medium text-ink tabular-nums underline-offset-4 hover:underline"
                    >
                      {formatPhone(o.customer.phoneE164)}
                    </a>
                    <a
                      href={whatsappHref(
                        o.customer.phoneE164,
                        `Bonjour ${o.customer.firstName}, nous avons bien reçu votre commande ${o.reference}.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cocoa underline-offset-4 hover:text-ink hover:underline"
                    >
                      Répondre sur WhatsApp
                    </a>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
