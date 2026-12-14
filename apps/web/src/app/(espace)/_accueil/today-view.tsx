'use client';

import { APPOINTMENT_STATUS_LABELS, type Role, type TodayDto } from '@caprice/types';
import Link from 'next/link';
import type { ComponentType, SVGProps } from 'react';
import { BagIcon, CalendarIcon, CashIcon, InboxIcon, TeamIcon } from '@/components/brand/icons';
import { FormMessage } from '@/components/ui/form';
import { formatPhone } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { ROLE_HOME } from '@/lib/navigation';
import { useSession } from '@/lib/session';
import { useApiResource } from '@/lib/use-api-resource';
import { STATUS_TONE } from './status-tone';

function longDate(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

function clock(iso: string | null, timeZone: string): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso));
}

function Stat({
  icon: Icon,
  value,
  label,
  href,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  value: number | string;
  label: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-sand text-[1.25rem] text-gold-deep">
        <Icon />
      </span>
      <span>
        <span
          className={`block font-display leading-none font-semibold text-ink tabular-nums ${typeof value === 'string' ? 'text-[1.55rem]' : 'text-[2rem]'}`}
        >
          {value}
        </span>
        <span className="mt-1 block text-[13px] text-cocoa">{label}</span>
      </span>
    </>
  );
  const classes =
    'flex h-full flex-col items-start gap-3 rounded-[14px] border border-line/80 bg-white/70 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-5';
  return href ? (
    <Link href={href} className={`${classes} transition-colors hover:border-gold-line`}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/**
 * Accueil de l'espace (planche 04, « Bonjour, Awa ») : l'activité du jour, comptée à partir
 * des enregistrements. Le net encaissé vient de la caisse (argent reçu moins argent rendu).
 */
export function TodayView({ role }: { role: Role }) {
  const { state } = useSession();
  const today = useApiResource<TodayDto>('/reports/today');
  if (state.status !== 'authenticated') return null;
  const firstName = state.user.displayName.split(' ')[0];
  const base = ROLE_HOME[role];
  const data = today.data;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="font-display text-[2.3rem] leading-tight font-medium text-ink sm:text-[2.6rem]">
            Bonjour, {firstName}
          </h1>
          <p className="mt-1 text-[15px] text-cocoa">Voici l’activité du jour.</p>
        </div>
        {data ? (
          <p className="rounded-[12px] border border-line/80 bg-white/70 px-4 py-2.5 text-right">
            <span className="block text-[12px] font-semibold text-ink">Aujourd’hui</span>
            <span className="block text-[13px] text-cocoa first-letter:uppercase">
              {longDate(data.date)}
            </span>
          </p>
        ) : null}
      </div>

      {today.error ? (
        <div className="mt-8">
          <FormMessage>{today.error}</FormMessage>
        </div>
      ) : null}
      {!data && !today.error ? (
        <p className="mt-8 text-sm text-muted" aria-busy="true">
          Chargement de l’activité du jour…
        </p>
      ) : null}

      {data ? (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-5">
            <li>
              <Stat icon={TeamIcon} value={data.counts.customersReceived} label="Clientes reçues" />
            </li>
            <li>
              <Stat icon={CalendarIcon} value={data.counts.appointments} label="Rendez-vous" />
            </li>
            {data.counts.pendingOrders !== null ? (
              <li>
                <Stat
                  icon={BagIcon}
                  value={data.counts.pendingOrders}
                  label="Commandes à traiter"
                  href={`${base}/commandes`}
                />
              </li>
            ) : null}
            {data.counts.collected !== null ? (
              <li>
                <Stat
                  icon={CashIcon}
                  value={formatFcfa(data.counts.collected)}
                  label="Encaissé aujourd’hui"
                  href={`${base}/caisse`}
                />
              </li>
            ) : null}
            <li className="col-span-2 md:col-span-1">
              <Stat
                icon={InboxIcon}
                value={data.counts.pendingRequests}
                label="Demandes à rappeler"
                href={`${base}/demandes`}
              />
            </li>
          </ul>

          <section
            aria-labelledby="rdv-jour"
            className="mt-8 rounded-[16px] border border-line/80 bg-white/70"
          >
            <h2
              id="rdv-jour"
              className="border-b border-line/70 px-5 py-4 font-display text-[1.45rem] font-medium text-ink sm:px-6"
            >
              Rendez-vous du jour
            </h2>
            {data.appointments.length === 0 ? (
              <p className="px-5 py-8 text-[15px] text-cocoa sm:px-6">
                Aucun rendez-vous planifié aujourd’hui.
                {data.counts.pendingRequests > 0 ? (
                  <>
                    {' '}
                    <Link
                      href={`${base}/demandes`}
                      className="font-medium text-gold-deep underline underline-offset-4"
                    >
                      {data.counts.pendingRequests === 1
                        ? '1 demande du site attend un rappel.'
                        : `${data.counts.pendingRequests} demandes du site attendent un rappel.`}
                    </Link>
                  </>
                ) : null}
              </p>
            ) : (
              <ul className="divide-y divide-line/70">
                {data.appointments.map((a) => {
                  const name = [a.customer.firstName, a.customer.lastName]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <li
                      key={a.id}
                      className="grid grid-cols-[4rem_1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[4.5rem_1.2fr_1.3fr_auto] sm:px-6"
                    >
                      <span className="text-[15px] font-semibold text-ink tabular-nums">
                        {clock(a.startAt, data.timeZone)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-medium text-ink">
                          {name}
                        </span>
                        {a.customer.phoneE164 ? (
                          <a
                            href={`tel:${a.customer.phoneE164}`}
                            className="text-[12.5px] text-muted tabular-nums hover:text-ink"
                          >
                            {formatPhone(a.customer.phoneE164)}
                          </a>
                        ) : null}
                      </span>
                      <span className="col-start-2 row-start-2 truncate text-[14px] text-cocoa sm:col-start-auto sm:row-start-auto">
                        {a.subject}
                        {a.employee ? ` · ${a.employee}` : ''}
                      </span>
                      <span
                        className={`col-start-3 row-span-2 row-start-1 justify-self-end rounded-full px-3 py-1 text-[12.5px] font-semibold whitespace-nowrap sm:col-start-auto sm:row-span-1 sm:row-start-auto ${STATUS_TONE[a.status]}`}
                      >
                        {APPOINTMENT_STATUS_LABELS[a.status]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
