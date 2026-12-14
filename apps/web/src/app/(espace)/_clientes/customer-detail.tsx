'use client';

import {
  APPOINTMENT_STATUS_LABELS,
  CUSTOMER_SOURCE_LABELS,
  type CustomerDetailDto,
  SETTLEMENT_LABELS,
} from '@caprice/types';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { formatPhone } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { whatsappHref } from '@/lib/site';
import { useApiResource } from '@/lib/use-api-resource';
import { STATUS_TONE } from '../_accueil/status-tone';
import { CustomerDialog } from './customer-dialog';
import { dateTime, fullName, lastVisit, MONTHS, shortDate } from './customer-format';
import { MergeDialog } from './merge-dialog';

const ORDER_STATUS_LABELS: Record<CustomerDetailDto['orders'][number]['status'], string> = {
  PENDING: 'Reçue',
  CONFIRMED: 'Confirmée',
  PREPARING: 'En préparation',
  READY: 'Prête',
  COMPLETED: 'Remise',
  CANCELLED: 'Annulée',
};

/** Fiche d'une cliente : coordonnées, notes, chiffres clés et historique complet. */
export function CustomerDetail({ id, base }: { id: string; base: string }) {
  const resource = useApiResource<CustomerDetailDto>(`/customers/${id}`);
  const [modal, setModal] = useState<'edit' | 'merge' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const c = resource.data;

  return (
    <div>
      <Link
        href={base}
        className="text-[14px] text-cocoa underline-offset-4 hover:text-ink hover:underline"
      >
        ← Toutes les clientes
      </Link>

      {resource.error ? (
        <div className="mt-6">
          <FormMessage>{resource.error}</FormMessage>
        </div>
      ) : null}
      {!c && !resource.error ? (
        <p className="mt-6 text-sm text-muted" aria-busy="true">
          Chargement de la fiche…
        </p>
      ) : null}

      {c ? (
        <>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="min-w-0">
              <h1 className="font-display text-[2.4rem] leading-tight text-ink">{fullName(c)}</h1>
              <p className="mt-1 text-[14px] text-cocoa">
                Fiche créée le {shortDate.format(new Date(c.createdAt))} ·{' '}
                {CUSTOMER_SOURCE_LABELS[c.source]}
                {c.mergedFromCount > 0
                  ? ` · ${c.mergedFromCount} doublon${c.mergedFromCount > 1 ? 's' : ''} fusionné${c.mergedFromCount > 1 ? 's' : ''}`
                  : ''}
              </p>
            </div>
            {!c.mergedInto ? (
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="quiet"
                  onClick={() => {
                    setNotice(null);
                    setModal('merge');
                  }}
                >
                  Fusionner un doublon
                </Button>
                <Button
                  onClick={() => {
                    setNotice(null);
                    setModal('edit');
                  }}
                >
                  Modifier
                </Button>
              </div>
            ) : null}
          </div>

          {c.mergedInto ? (
            <div className="mt-6">
              <FormMessage tone="info">
                Cette fiche était un doublon : elle a été fusionnée dans celle de{' '}
                <Link href={`${base}/${c.mergedInto.id}`} className="font-semibold underline">
                  {c.mergedInto.name}
                </Link>
                , qui contient désormais tout son historique.
              </FormMessage>
            </div>
          ) : null}
          {notice ? (
            <div className="mt-6">
              <FormMessage tone="success">{notice}</FormMessage>
            </div>
          ) : null}

          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
            <section
              aria-label="Coordonnées"
              className="space-y-4 rounded-[16px] border border-line/80 bg-white/70 px-5 py-5 sm:px-6"
            >
              <Info label="Téléphone">
                {c.phoneE164 ? (
                  <span className="flex flex-wrap gap-x-4 gap-y-1">
                    <a
                      href={`tel:${c.phoneE164}`}
                      className="font-medium tabular-nums underline-offset-4 hover:underline"
                    >
                      {formatPhone(c.phoneE164)}
                    </a>
                    <a
                      href={whatsappHref(c.whatsappE164 ?? c.phoneE164, `Bonjour ${c.firstName}, `)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cocoa underline-offset-4 hover:text-ink hover:underline"
                    >
                      WhatsApp
                    </a>
                  </span>
                ) : (
                  <span className="text-muted">Non renseigné</span>
                )}
              </Info>
              {c.whatsappE164 && c.whatsappE164 !== c.phoneE164 ? (
                <Info label="WhatsApp">
                  <span className="tabular-nums">{formatPhone(c.whatsappE164)}</span>
                </Info>
              ) : null}
              <Info label="E-mail">
                {c.email ? (
                  <a
                    href={`mailto:${c.email}`}
                    className="break-all underline-offset-4 hover:underline"
                  >
                    {c.email}
                  </a>
                ) : (
                  <span className="text-muted">Non renseigné</span>
                )}
              </Info>
              <Info label="Anniversaire">
                {c.birthDay && c.birthMonth ? (
                  `${c.birthDay === 1 ? '1er' : c.birthDay} ${MONTHS[c.birthMonth - 1]}`
                ) : (
                  <span className="text-muted">Non renseigné</span>
                )}
              </Info>
              <Info label="Nouveautés du salon">
                {c.marketingConsent ? 'Accepte de les recevoir' : 'Ne pas lui en envoyer'}
              </Info>
              <Info label="Notes internes">
                {c.notes ? (
                  <span className="whitespace-pre-line">{c.notes}</span>
                ) : (
                  <span className="text-muted">Aucune</span>
                )}
              </Info>
            </section>

            <div className="min-w-0 space-y-6">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Visites" value={String(c.visits)} detail={lastVisit(c)} />
                <Stat label="À venir" value={String(c.stats.upcoming)} />
                <Stat
                  label="Absences · annulations"
                  value={`${c.stats.noShows} · ${c.stats.cancelled}`}
                />
                <Stat
                  label="Réglé au salon"
                  value={formatFcfa(c.stats.paid)}
                  detail={
                    c.stats.outstanding > 0
                      ? `Reste à payer : ${formatFcfa(c.stats.outstanding)}`
                      : undefined
                  }
                  alert={c.stats.outstanding > 0}
                />
              </dl>

              <History title="Rendez-vous" empty="Aucun rendez-vous." count={c.appointments.length}>
                {c.appointments.map((a) => (
                  <li
                    key={a.id}
                    className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[13rem_1fr_auto]"
                  >
                    <span className="text-[14px] text-ink tabular-nums">
                      {a.startAt ? dateTime.format(new Date(a.startAt)) : 'Date à fixer'}
                    </span>
                    <span className="text-[14px] text-cocoa">
                      {a.label} <span className="text-muted">· {a.number}</span>
                    </span>
                    <span
                      className={`w-fit rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_TONE[a.status]}`}
                    >
                      {APPOINTMENT_STATUS_LABELS[a.status]}
                    </span>
                  </li>
                ))}
              </History>

              <History title="Tickets de caisse" empty="Aucun ticket." count={c.sales.length}>
                {c.sales.map((s) => (
                  <li
                    key={s.id}
                    className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[13rem_1fr_auto]"
                  >
                    <span className="text-[14px] text-ink tabular-nums">
                      {shortDate.format(new Date(s.createdAt))}
                    </span>
                    <span className="text-[14px] text-cocoa">
                      {s.number}
                      {s.voided ? (
                        <span className="text-muted"> · annulé</span>
                      ) : (
                        <span className="text-muted"> · {SETTLEMENT_LABELS[s.settlement]}</span>
                      )}
                    </span>
                    <span
                      className={`text-[14px] font-semibold tabular-nums ${s.voided ? 'text-muted line-through' : 'text-ink'}`}
                    >
                      {formatFcfa(s.total)}
                    </span>
                  </li>
                ))}
              </History>

              <History title="Commandes du site" empty="Aucune commande." count={c.orders.length}>
                {c.orders.map((o) => (
                  <li
                    key={o.id}
                    className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[13rem_1fr_auto]"
                  >
                    <span className="text-[14px] text-ink tabular-nums">
                      {shortDate.format(new Date(o.createdAt))}
                    </span>
                    <span className="text-[14px] text-cocoa">
                      {o.reference}{' '}
                      <span className="text-muted">· {ORDER_STATUS_LABELS[o.status]}</span>
                    </span>
                    <span className="text-[14px] font-semibold text-ink tabular-nums">
                      {formatFcfa(o.total)}
                    </span>
                  </li>
                ))}
              </History>
            </div>
          </div>

          {modal === 'edit' ? (
            <CustomerDialog
              base={base}
              customer={c}
              onClose={() => setModal(null)}
              onSaved={(saved) => {
                setModal(null);
                resource.setData(saved);
                setNotice('Fiche enregistrée.');
              }}
            />
          ) : null}
          {modal === 'merge' ? (
            <MergeDialog
              target={c}
              onClose={() => setModal(null)}
              onMerged={(merged) => {
                setModal(null);
                resource.setData(merged);
                setNotice('Doublon fusionné : son historique est maintenant sur cette fiche.');
              }}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[12.5px] font-medium tracking-wide text-muted uppercase">{label}</p>
      <div className="mt-0.5 text-[15px] text-ink">{children}</div>
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
  alert = false,
}: {
  label: string;
  value: string;
  detail?: string;
  alert?: boolean;
}) {
  return (
    <div className="rounded-[16px] border border-line/80 bg-white/70 px-4 py-3.5">
      <dt className="text-[13px] text-cocoa">{label}</dt>
      <dd className="mt-1 font-display text-[1.6rem] leading-none text-ink tabular-nums">
        {value}
      </dd>
      {detail ? (
        <dd className={`mt-1.5 text-[12.5px] ${alert ? 'text-danger' : 'text-muted'}`}>{detail}</dd>
      ) : null}
    </div>
  );
}

function History({
  title,
  empty,
  count,
  children,
}: {
  title: string;
  empty: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="rounded-[16px] border border-line/80 bg-white/70 px-5 py-4 sm:px-6"
    >
      <h2 className="font-display text-[1.45rem] text-ink">{title}</h2>
      {count === 0 ? (
        <p className="mt-1 text-[14px] text-muted">{empty}</p>
      ) : (
        <ul className="mt-1 divide-y divide-line/70">{children}</ul>
      )}
    </section>
  );
}
