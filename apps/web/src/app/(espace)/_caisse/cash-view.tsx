'use client';

import {
  type CashDayDto,
  PAYMENT_KIND_LABELS,
  type PaymentDto,
  type Role,
  type SaleDto,
  SETTLEMENT_LABELS,
  type SettlementStatus,
} from '@caprice/types';
import { addDays } from '@caprice/validation';
import { useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { SALON_TIMEZONE } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { useApiResource } from '@/lib/use-api-resource';
import {
  NoMethods,
  PaymentDialog,
  ReasonDialog,
  RefundDialog,
  usePaymentMethods,
} from './payment-dialogs';
import { ClosureSummary, CloseDayDialog } from './close-day';
import { SaleDialog } from './sale-dialog';

const SETTLEMENT_TONE: Record<SettlementStatus, string> = {
  UNPAID: 'bg-danger/10 text-danger',
  PARTIALLY_PAID: 'bg-gold/15 text-gold-deep',
  PAID: 'bg-success/10 text-success',
  PARTIALLY_REFUNDED: 'bg-sand text-cocoa',
  REFUNDED: 'bg-sand text-cocoa',
};

const time = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: SALON_TIMEZONE,
});

function dayTitle(date: string, today: string): string {
  const label = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
  if (date === today) return `Aujourd’hui, ${label}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

type Modal =
  | { type: 'sale' }
  | { type: 'pay'; sale: SaleDto }
  | { type: 'void-sale'; sale: SaleDto }
  | { type: 'void-payment'; payment: PaymentDto }
  | { type: 'refund'; payment: PaymentDto }
  | { type: 'close' };

/**
 * Caisse d'une journée : tickets, encaissements, acomptes et remboursements. Le net encaissé
 * compte l'argent réellement reçu moins l'argent rendu ; les saisies annulées restent visibles,
 * barrées, avec leur motif.
 */
export function CashView({ role }: { role: Role }) {
  const owner = role === 'OWNER';
  const [date, setDate] = useState<string | null>(null);
  const day = useApiResource<CashDayDto>(date ? `/cash/day?date=${date}` : '/cash/day');
  const methods = usePaymentMethods();
  const [modal, setModal] = useState<Modal | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const data = day.data;
  const current = date ?? data?.date ?? null;
  const isToday = !!data && current === data.today;
  const closed = !!data?.closure;
  // La réception clôture la journée en cours, la direction aussi un jour passé resté ouvert.
  const canClose = !!data && !closed && (isToday || (owner && current! < data.today));

  function done(message: string) {
    setModal(null);
    setNotice(message);
    void day.reload();
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.4rem] leading-tight text-ink">Caisse</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
            Tickets du salon, encaissements, acomptes et remboursements. Une saisie ne se modifie
            pas : elle s’annule avec un motif, le jour même, avant la clôture.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canClose ? (
            <Button
              variant="quiet"
              onClick={() => {
                setNotice(null);
                setModal({ type: 'close' });
              }}
            >
              Clôturer la journée
            </Button>
          ) : null}
          <Button
            disabled={isToday && closed}
            onClick={() => {
              setNotice(null);
              setModal({ type: 'sale' });
            }}
          >
            Nouveau ticket
          </Button>
        </div>
      </div>

      {methods.data && methods.active.length === 0 ? (
        <div className="mt-6 max-w-2xl">
          <NoMethods owner={owner} />
        </div>
      ) : null}

      {data && current ? (
        <nav
          aria-label="Choisir le jour"
          className="mt-8 flex flex-wrap items-center justify-between gap-2 border-y border-line/70 py-3"
        >
          <button
            type="button"
            onClick={() => setDate(addDays(current, -1))}
            className="inline-flex h-9 items-center rounded-[8px] px-3 text-[14px] text-cocoa hover:bg-sand"
          >
            ← Veille
          </button>
          <h2 className="order-first w-full text-center font-display text-[1.3rem] text-ink sm:order-none sm:w-auto sm:min-w-[14rem] sm:flex-1 sm:text-[1.4rem]">
            {dayTitle(current, data.today)}
          </h2>
          <button
            type="button"
            disabled={isToday}
            onClick={() => setDate(addDays(current, 1))}
            className="inline-flex h-9 items-center rounded-[8px] px-3 text-[14px] text-cocoa hover:bg-sand disabled:invisible"
          >
            Lendemain →
          </button>
          <div className="flex w-full justify-center gap-2 sm:w-auto">
            {!isToday ? (
              <button
                type="button"
                onClick={() => setDate(data.today)}
                className="inline-flex h-9 items-center rounded-[8px] border border-line px-3 text-[13px] font-medium text-ink hover:bg-sand"
              >
                Aujourd’hui
              </button>
            ) : null}
            <label className="sr-only" htmlFor="jour-caisse">
              Aller au jour
            </label>
            <input
              id="jour-caisse"
              type="date"
              max={data.today}
              value={current}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="h-9 rounded-[8px] border border-line bg-white/70 px-2 text-[13px] text-ink"
            />
          </div>
        </nav>
      ) : null}

      <div className="mt-6 space-y-4">
        {notice ? <FormMessage tone="success">{notice}</FormMessage> : null}
        {day.error ? <FormMessage>{day.error}</FormMessage> : null}
        {!data && !day.error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement de la caisse…
          </p>
        ) : null}
      </div>

      {data ? (
        <>
          {data.closure ? (
            <div className="mt-6">
              <ClosureSummary closure={data.closure} />
            </div>
          ) : null}

          <section
            aria-label="Totaux de la journée"
            className="mt-6 grid gap-x-6 gap-y-5 rounded-[16px] border border-line/80 bg-white/70 px-5 py-5 sm:px-6 md:grid-cols-[auto_1fr]"
          >
            <div className="md:border-r md:border-line/70 md:pr-8">
              <p className="text-[13px] text-cocoa">Net encaissé</p>
              <p className="mt-1 font-display text-[2.4rem] leading-none font-semibold text-ink tabular-nums">
                {formatFcfa(data.totals.net)}
              </p>
              <p className="mt-2 text-[13px] text-muted tabular-nums">
                {formatFcfa(data.totals.received)} reçus
                {data.totals.refunded > 0
                  ? ` · ${formatFcfa(data.totals.refunded)} remboursés`
                  : ''}
              </p>
            </div>
            {data.totals.byMethod.length > 0 ? (
              <ul className="grid content-center gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.totals.byMethod.map((m) => (
                  <li key={m.label} className="flex justify-between gap-3 text-[14px]">
                    <span className="text-cocoa">{m.label}</span>
                    <span className="font-semibold text-ink tabular-nums">{formatFcfa(m.net)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="self-center text-[14px] text-muted">Aucun encaissement ce jour-là.</p>
            )}
          </section>

          <section aria-labelledby="tickets" className="mt-8">
            <h2 id="tickets" className="font-display text-[1.6rem] text-ink">
              Tickets
            </h2>
            {data.sales.length === 0 ? (
              <p className="mt-3 rounded-[12px] border border-line/80 bg-white/60 px-5 py-5 text-[15px] text-cocoa">
                Aucun ticket ce jour-là.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/70">
                {data.sales.map((s) => {
                  const voided = s.status === 'VOIDED';
                  return (
                    <li
                      key={s.id}
                      className="grid gap-x-6 gap-y-3 px-5 py-4 sm:px-6 md:grid-cols-[1fr_auto] md:items-center"
                    >
                      <div className={`min-w-0 ${voided ? 'opacity-60' : ''}`}>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="text-[15.5px] font-medium text-ink">
                            {s.customerName ?? 'Cliente de passage'}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                              voided
                                ? 'bg-danger/10 text-danger'
                                : SETTLEMENT_TONE[s.settlementStatus]
                            }`}
                          >
                            {voided ? 'Annulé' : SETTLEMENT_LABELS[s.settlementStatus]}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[14px] text-cocoa">
                          {s.items
                            .map((i) => (i.quantity > 1 ? `${i.label} × ${i.quantity}` : i.label))
                            .join(', ')}
                        </p>
                        <p className="text-[13px] text-muted tabular-nums">
                          {time.format(new Date(s.createdAt))} · {s.number}
                          {s.appointment ? ` · ${s.appointment.number}` : ''} · {s.createdBy}
                        </p>
                        {voided && s.voidReason ? (
                          <p className="mt-1 text-[13px] text-danger">Motif : {s.voidReason}</p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:justify-end">
                        <div className="text-right tabular-nums">
                          <p
                            className={`text-[15.5px] font-semibold text-ink ${voided ? 'line-through' : ''}`}
                          >
                            {formatFcfa(s.total)}
                          </p>
                          {!voided && s.remaining > 0 ? (
                            <p className="text-[13px] text-danger">
                              Reste {formatFcfa(s.remaining)}
                            </p>
                          ) : s.discountTotal > 0 ? (
                            <p className="text-[13px] text-muted">
                              Remise {formatFcfa(s.discountTotal)}
                            </p>
                          ) : null}
                        </div>
                        {!voided &&
                        s.remaining > 0 &&
                        methods.active.length > 0 &&
                        !(isToday && closed) ? (
                          <Button
                            className="!h-9 !px-4"
                            onClick={() => setModal({ type: 'pay', sale: s })}
                            aria-label={`Encaisser le reste : ${s.number}`}
                          >
                            Encaisser
                          </Button>
                        ) : null}
                        {!voided && s.amountPaid === 0 ? (
                          <Button
                            variant="danger-quiet"
                            onClick={() => setModal({ type: 'void-sale', sale: s })}
                            aria-label={`Annuler le ticket ${s.number}`}
                          >
                            Annuler
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="mouvements" className="mt-10">
            <h2 id="mouvements" className="font-display text-[1.6rem] text-ink">
              Encaissements et remboursements
            </h2>
            {data.payments.length === 0 ? (
              <p className="mt-3 rounded-[12px] border border-line/80 bg-white/60 px-5 py-5 text-[15px] text-cocoa">
                Aucun mouvement d’argent ce jour-là.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/70">
                {data.payments.map((p) => {
                  const voided = p.status === 'VOIDED';
                  const out = p.kind === 'REFUND';
                  return (
                    <li
                      key={p.id}
                      className="grid gap-x-6 gap-y-2 px-5 py-3.5 sm:px-6 md:grid-cols-[4rem_1fr_auto] md:items-center"
                    >
                      <span className="text-[14px] font-semibold text-ink tabular-nums">
                        {time.format(new Date(p.paidAt))}
                      </span>
                      <div className={`min-w-0 ${voided ? 'opacity-60' : ''}`}>
                        <p className="text-[14.5px] text-ink">
                          <span className="font-medium">{PAYMENT_KIND_LABELS[p.kind]}</span>
                          {' · '}
                          {p.method.label}
                          {p.externalReference ? ` · ${p.externalReference}` : ''}
                          {voided ? <span className="text-danger"> · annulé</span> : null}
                        </p>
                        <p className="text-[13px] text-muted">
                          {p.number}
                          {p.sale ? ` · ${p.sale.number}` : ''}
                          {p.appointment && !p.sale ? ` · ${p.appointment.number}` : ''}
                          {p.order ? ` · ${p.order.number}` : ''}
                          {p.refundOf ? ` · sur ${p.refundOf}` : ''}
                          {p.customerName ? ` · ${p.customerName}` : ''} · {p.receivedBy}
                        </p>
                        {p.reason ? (
                          <p className={`text-[13px] ${voided ? 'text-danger' : 'text-cocoa'}`}>
                            Motif : {p.reason}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 md:justify-end">
                        <span
                          className={`text-[15px] font-semibold tabular-nums ${
                            voided ? 'text-muted line-through' : out ? 'text-danger' : 'text-ink'
                          }`}
                        >
                          {out ? '− ' : ''}
                          {formatFcfa(p.amount)}
                        </span>
                        {owner && p.refundable > 0 && !(isToday && closed) ? (
                          <Button
                            variant="quiet"
                            onClick={() => setModal({ type: 'refund', payment: p })}
                            aria-label={`Rembourser ${p.number}`}
                          >
                            Rembourser
                          </Button>
                        ) : null}
                        {!voided && isToday && !closed && (owner || !out) ? (
                          <Button
                            variant="danger-quiet"
                            onClick={() => setModal({ type: 'void-payment', payment: p })}
                            aria-label={`Annuler ${p.number}`}
                          >
                            Annuler
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : null}

      {modal?.type === 'close' && data ? (
        <CloseDayDialog
          day={data}
          onClose={() => setModal(null)}
          onDone={(next) => {
            setModal(null);
            day.setData(next);
            setNotice('Journée clôturée.');
          }}
        />
      ) : null}
      {modal?.type === 'sale' ? (
        <SaleDialog
          methods={methods.active}
          owner={owner}
          onClose={() => setModal(null)}
          onCreated={(sale) => {
            if (current !== data?.today) setDate(null);
            done(`Ticket ${sale.number} enregistré : ${formatFcfa(sale.total)}.`);
          }}
        />
      ) : null}
      {modal?.type === 'pay' ? (
        <PaymentDialog
          kind="PAYMENT"
          target={modal.sale.id}
          title="Encaisser"
          description={`${modal.sale.number} · ${modal.sale.customerName ?? 'Cliente de passage'}`}
          suggested={modal.sale.remaining}
          methods={methods.active}
          owner={owner}
          onClose={() => setModal(null)}
          onDone={(p) => done(`${formatFcfa(p.amount)} encaissés sur ${modal.sale.number}.`)}
        />
      ) : null}
      {modal?.type === 'refund' ? (
        <RefundDialog
          payment={modal.payment}
          methods={methods.active}
          onClose={() => setModal(null)}
          onDone={() => done(`Remboursement enregistré sur ${modal.payment.number}.`)}
        />
      ) : null}
      {modal?.type === 'void-sale' ? (
        <ReasonDialog
          title="Annuler le ticket"
          description={`${modal.sale.number} · les produits reviennent en stock ; le ticket reste visible, barré.`}
          confirmLabel="Annuler le ticket"
          path={`/sales/${modal.sale.id}/void`}
          onClose={() => setModal(null)}
          onDone={() => done(`Ticket ${modal.sale.number} annulé.`)}
        />
      ) : null}
      {modal?.type === 'void-payment' ? (
        <ReasonDialog
          title="Annuler une saisie"
          description={`${modal.payment.number} · ${formatFcfa(modal.payment.amount)}. Pour de l’argent déjà rendu à la cliente, utilisez plutôt un remboursement.`}
          confirmLabel="Annuler la saisie"
          path={`/payments/${modal.payment.id}/void`}
          onClose={() => setModal(null)}
          onDone={() => done(`Saisie ${modal.payment.number} annulée.`)}
        />
      ) : null}
    </div>
  );
}
