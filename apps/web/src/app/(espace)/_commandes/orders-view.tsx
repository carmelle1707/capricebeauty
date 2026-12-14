'use client';

import {
  ORDER_STATUS_LABELS,
  type OrderSummaryDto,
  type PaymentDto,
  SETTLEMENT_LABELS,
} from '@caprice/types';
import { useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatPhone } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { useSession } from '@/lib/session';
import { whatsappHref } from '@/lib/site';
import { useApiResource } from '@/lib/use-api-resource';
import {
  PaymentDialog,
  ReasonDialog,
  RefundDialog,
  usePaymentMethods,
} from '../_caisse/payment-dialogs';

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Abidjan',
});

const TONE: Record<OrderSummaryDto['status'], string> = {
  PENDING: 'bg-sand text-cocoa',
  CONFIRMED: 'bg-success/10 text-success',
  PREPARING: 'bg-gold/15 text-gold-deep',
  READY: 'bg-gold/15 text-gold-deep',
  COMPLETED: 'bg-success/10 text-success',
  CANCELLED: 'bg-danger/10 text-danger',
};

type Modal =
  | { kind: 'pay' | 'cancel'; order: OrderSummaryDto }
  | { kind: 'refund'; payment: PaymentDto }
  | null;

/** Message WhatsApp adapté à l'étape de la commande. */
function whatsappText(o: OrderSummaryDto) {
  const hello = `Bonjour ${o.customer.firstName}, `;
  switch (o.status) {
    case 'CONFIRMED':
      return `${hello}votre commande ${o.reference} est confirmée. Nous vous prévenons dès qu’elle est prête.`;
    case 'READY':
      return o.fulfillmentMethod === 'DELIVERY'
        ? `${hello}votre commande ${o.reference} est prête et part en livraison.`
        : `${hello}votre commande ${o.reference} est prête : vous pouvez venir la retirer au salon.`;
    default:
      return `${hello}nous avons bien reçu votre commande ${o.reference}.`;
  }
}

/**
 * Commandes du site : confirmer (le stock est réservé), marquer prête, remettre (le stock sort),
 * encaisser — y compris après la remise, pour un paiement à la livraison — ou annuler avec motif.
 */
export function OrdersView() {
  const [scope, setScope] = useState<'open' | 'done'>('open');
  const orders = useApiResource<OrderSummaryDto[]>(
    `/orders${scope === 'done' ? '?scope=done' : ''}`,
  );
  const methods = usePaymentMethods();
  const { state } = useSession();
  const owner = state.status === 'authenticated' && state.user.role === 'OWNER';
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  function replace(updated: OrderSummaryDto) {
    orders.setData((orders.data ?? []).map((o) => (o.id === updated.id ? updated : o)));
  }

  async function step(o: OrderSummaryDto, action: 'confirm' | 'ready' | 'complete', done: string) {
    setBusy(`${o.id}:${action}`);
    setNotice(null);
    try {
      replace(await api<OrderSummaryDto>(`/orders/${o.id}/${action}`, { method: 'POST' }));
      setNotice({ tone: 'success', text: done });
    } catch (err) {
      setNotice({
        tone: 'error',
        text: err instanceof ApiError ? err.message : 'Action impossible pour le moment.',
      });
    } finally {
      setBusy(null);
    }
  }

  function finish(text: string) {
    setModal(null);
    setNotice({ tone: 'success', text });
    orders.reload();
  }

  return (
    <div>
      <div className="max-w-2xl">
        <h1 className="font-display text-[2.4rem] leading-tight text-ink">Commandes</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
          Commandes passées sur le site. À la confirmation, les produits sont réservés ; à la
          remise, ils sortent du stock. L’argent reçu compte dans la caisse du jour.
        </p>
      </div>

      <div role="group" aria-label="Afficher" className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['open', 'À traiter'],
            ['done', 'Historique (60 jours)'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={scope === value}
            onClick={() => {
              setScope(value);
              setNotice(null);
            }}
            className={`h-9 rounded-[6px] border px-3.5 text-[14px] transition-colors ${
              scope === value
                ? 'border-ink bg-ink text-cream'
                : 'border-line bg-white/60 text-cocoa hover:border-cocoa/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {notice ? (
          <FormMessage tone={notice.tone === 'success' ? 'success' : 'error'}>
            {notice.text}
          </FormMessage>
        ) : null}
        {orders.error ? <FormMessage>{orders.error}</FormMessage> : null}
        {orders.data === null && !orders.error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement des commandes…
          </p>
        ) : null}
        {orders.data?.length === 0 ? (
          <p className="rounded-[12px] border border-line/80 bg-white/60 px-5 py-6 text-[15px] text-cocoa">
            {scope === 'open'
              ? 'Aucune commande à traiter.'
              : 'Aucune commande remise ou annulée ces 60 derniers jours.'}
          </p>
        ) : null}
      </div>

      {orders.data && orders.data.length > 0 ? (
        <ul className="mt-4 divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/70">
          {orders.data.map((o) => {
            const name = [o.customer.firstName, o.customer.lastName].filter(Boolean).join(' ');
            const remaining = o.total - o.amountPaid;
            const open = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'].includes(o.status);
            const payable = o.status !== 'PENDING' && o.status !== 'CANCELLED' && remaining > 0;
            const is = (action: string) => busy === `${o.id}:${action}`;
            return (
              <li
                key={o.id}
                className="grid gap-x-8 gap-y-4 px-5 py-5 sm:px-6 lg:grid-cols-[1fr_auto]"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-[16px] font-medium text-ink">{name}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${TONE[o.status]}`}
                    >
                      {ORDER_STATUS_LABELS[o.status]}
                    </span>
                    <span className="text-[13px] text-muted tabular-nums">
                      {o.reference} · reçue le {dateTime.format(new Date(o.createdAt))}
                    </span>
                  </p>
                  <ul className="mt-2 space-y-0.5 text-[15px] text-ink">
                    {o.items.map((item, i) => (
                      <li key={`${item.name}-${i}`} className="flex max-w-md justify-between gap-6">
                        <span>
                          {item.quantity} × {item.name}
                        </span>
                        <span className="text-cocoa tabular-nums">{formatFcfa(item.total)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[14px] text-cocoa">
                    {o.fulfillmentMethod === 'DELIVERY'
                      ? `Livraison : ${o.deliveryAddress ?? '—'}${
                          o.deliveryFee > 0 ? ` (+ ${formatFcfa(o.deliveryFee)})` : ''
                        }`
                      : 'Retrait au salon'}
                  </p>
                  <p className="mt-1 text-[14px] text-cocoa">
                    Total{' '}
                    <span className="font-semibold text-ink tabular-nums">
                      {formatFcfa(o.total)}
                    </span>
                    {o.status !== 'CANCELLED' ? (
                      <>
                        {' · '}
                        {SETTLEMENT_LABELS[o.settlementStatus]}
                        {o.amountPaid > 0 ? ` (${formatFcfa(o.amountPaid)} reçus)` : ''}
                        {remaining > 0 && o.amountPaid > 0 ? (
                          <span className="text-danger"> · reste {formatFcfa(remaining)}</span>
                        ) : null}
                      </>
                    ) : null}
                  </p>
                  {o.note ? (
                    <p className="mt-2 max-w-2xl border-l-2 border-gold-line/60 pl-3 text-[14px] leading-relaxed text-cocoa">
                      {o.note}
                    </p>
                  ) : null}
                  {o.cancellationReason ? (
                    <p className="mt-2 text-[14px] text-danger">Annulée : {o.cancellationReason}</p>
                  ) : null}
                  {o.payments.length > 0 ? (
                    <ul className="mt-2 space-y-0.5 text-[13px] text-cocoa">
                      {o.payments.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center gap-x-2">
                          <span className={p.status === 'VOIDED' ? 'line-through' : undefined}>
                            {p.kind === 'REFUND' ? 'Remboursé' : 'Reçu'} {formatFcfa(p.amount)} ·{' '}
                            {p.method.label} · {dateTime.format(new Date(p.paidAt))} · {p.number}
                          </span>
                          {owner && p.refundable > 0 ? (
                            <button
                              type="button"
                              onClick={() => setModal({ kind: 'refund', payment: p })}
                              className="text-cocoa underline underline-offset-4 hover:text-ink"
                            >
                              Rembourser
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="flex flex-col gap-3 lg:items-end">
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    {o.status === 'PENDING' ? (
                      <Button
                        className="!h-9"
                        pending={is('confirm')}
                        onClick={() =>
                          void step(
                            o,
                            'confirm',
                            `Commande ${o.reference} confirmée : stock réservé.`,
                          )
                        }
                      >
                        Confirmer
                      </Button>
                    ) : null}
                    {o.status === 'CONFIRMED' ? (
                      <Button
                        variant="quiet"
                        className="!h-9"
                        pending={is('ready')}
                        onClick={() => void step(o, 'ready', `Commande ${o.reference} prête.`)}
                      >
                        Marquer prête
                      </Button>
                    ) : null}
                    {o.status === 'CONFIRMED' || o.status === 'READY' ? (
                      <Button
                        className="!h-9"
                        pending={is('complete')}
                        onClick={() =>
                          void step(
                            o,
                            'complete',
                            `Commande ${o.reference} remise : les produits sont sortis du stock.`,
                          )
                        }
                      >
                        {o.fulfillmentMethod === 'DELIVERY' ? 'Livrée' : 'Remise'}
                      </Button>
                    ) : null}
                    {payable ? (
                      <Button
                        variant="quiet"
                        className="!h-9"
                        onClick={() => setModal({ kind: 'pay', order: o })}
                      >
                        Encaisser
                      </Button>
                    ) : null}
                    {open ? (
                      <Button
                        variant="danger-quiet"
                        onClick={() => setModal({ kind: 'cancel', order: o })}
                      >
                        Annuler
                      </Button>
                    ) : null}
                  </div>
                  {o.customer.phoneE164 ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] lg:justify-end">
                      <a
                        href={`tel:${o.customer.phoneE164}`}
                        className="text-ink tabular-nums underline-offset-4 hover:underline"
                      >
                        {formatPhone(o.customer.phoneE164)}
                      </a>
                      <a
                        href={whatsappHref(o.customer.phoneE164, whatsappText(o))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cocoa underline-offset-4 hover:text-ink hover:underline"
                      >
                        Écrire sur WhatsApp
                      </a>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {modal?.kind === 'pay' ? (
        <PaymentDialog
          kind="ORDER"
          target={modal.order.id}
          title="Encaisser la commande"
          description={`${modal.order.reference} · ${modal.order.customer.firstName}`}
          suggested={modal.order.total - modal.order.amountPaid}
          methods={methods.active}
          owner={owner}
          onClose={() => setModal(null)}
          onDone={(p) => finish(`${formatFcfa(p.amount)} encaissés sur ${modal.order.reference}.`)}
        />
      ) : null}
      {modal?.kind === 'cancel' ? (
        <ReasonDialog
          title={`Annuler la commande ${modal.order.reference}`}
          description="Le motif est conservé dans l’historique. Les produits réservés redeviennent disponibles."
          confirmLabel="Annuler la commande"
          path={`/orders/${modal.order.id}/cancel`}
          onClose={() => setModal(null)}
          onDone={() => finish(`Commande ${modal.order.reference} annulée.`)}
        />
      ) : null}
      {modal?.kind === 'refund' ? (
        <RefundDialog
          payment={modal.payment}
          methods={methods.active}
          onClose={() => setModal(null)}
          onDone={() => finish(`Remboursement de ${modal.payment.number} enregistré.`)}
        />
      ) : null}
    </div>
  );
}
