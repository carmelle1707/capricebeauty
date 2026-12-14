'use client';

import type { OverviewDto } from '@caprice/types';
import Link from 'next/link';
import { useState } from 'react';
import { FormMessage } from '@/components/ui/form';
import { formatFcfa } from '@/lib/service-format';
import { useApiResource } from '@/lib/use-api-resource';

const PERIODS = [
  { days: 7, label: '7 jours' },
  { days: 30, label: '30 jours' },
  { days: 90, label: '90 jours' },
] as const;

const shortDay = (date: string, days: number) =>
  new Intl.DateTimeFormat('fr-FR', {
    ...(days <= 7 ? { weekday: 'short' } : {}),
    day: 'numeric',
    ...(days > 7 ? { month: 'short' } : {}),
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

const longDay = (date: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

function Figure({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div className="border-l border-line/80 pl-4">
      <p className="font-display text-[1.9rem] leading-none font-semibold text-ink tabular-nums">
        {value}
      </p>
      <p className="mt-1.5 text-[13px] text-cocoa">{label}</p>
      {hint ? <p className="mt-0.5 text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
}

type Metric = 'collected' | 'completed';
const METRICS: Record<Metric, { label: string; column: string; format: (n: number) => string }> = {
  collected: { label: 'Encaissé net par jour', column: 'Net encaissé', format: formatFcfa },
  completed: { label: 'Rendez-vous terminés par jour', column: 'Terminés', format: String },
};

/**
 * Colonnes par jour : une seule série à la fois (encaissé ou terminés), jamais deux échelles.
 * Or du salon, valeur au survol, tableau pour les lecteurs d'écran.
 */
function DailyColumns({ data }: { data: OverviewDto }) {
  const [metric, setMetric] = useState<Metric>('collected');
  const { label, column, format } = METRICS[metric];
  const value = (d: OverviewDto['perDay'][number]) => Math.max(0, d[metric]);
  const max = Math.max(1, ...data.perDay.map(value));
  const every = data.days <= 7 ? 1 : data.days <= 30 ? 5 : 15;
  return (
    <figure>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <figcaption className="text-[14px] font-medium text-ink">{label}</figcaption>
        <div
          role="group"
          aria-label="Donnée affichée"
          className="flex rounded-[8px] bg-sand/70 p-0.5"
        >
          {(['collected', 'completed'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              className="rounded-[6px] px-2.5 py-1 text-[12px] font-medium text-cocoa aria-pressed:bg-white aria-pressed:text-ink"
            >
              {m === 'collected' ? 'Encaissé' : 'Terminés'}
            </button>
          ))}
        </div>
      </div>
      <div
        className="mt-4 flex h-40 items-end gap-[2px] border-b border-line lg:h-56"
        aria-hidden="true"
      >
        {data.perDay.map((d) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[4px] bg-gold-deep/85 transition-colors group-hover:bg-gold-deep"
              style={{ height: value(d) ? `${(value(d) / max) * 100}%` : 0 }}
            />
            {value(d) === 0 ? <div className="h-px w-full bg-line" /> : null}
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-[6px] bg-espresso px-2 py-1 text-[12px] whitespace-nowrap text-cream group-hover:block">
              {longDay(d.date)} : {format(d[metric])}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[2px] text-[11px] text-muted" aria-hidden="true">
        {data.perDay.map((d, i) => (
          <span key={d.date} className="flex-1 truncate text-center">
            {i % every === 0 || i === data.perDay.length - 1 ? shortDay(d.date, data.days) : ''}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Jour</th>
            <th>{column}</th>
          </tr>
        </thead>
        <tbody>
          {data.perDay.map((d) => (
            <tr key={d.date}>
              <td>{longDay(d.date)}</td>
              <td>{format(d[metric])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
/**
 * Synthèse de la patronne (planche 04, tableau de bord) sur 7, 30 ou 90 jours. Le chiffre
 * d'affaires est l'argent réellement encaissé moins l'argent rendu, jamais le montant des commandes.
 */
export function OverviewSection() {
  const [days, setDays] = useState<7 | 30 | 90>(7);
  const overview = useApiResource<OverviewDto>(`/reports/overview?days=${days}`);
  const data = overview.data?.days === days ? overview.data : null;
  const topMax = Math.max(1, ...(data?.topServices.map((s) => s.count) ?? []));

  return (
    <section aria-labelledby="synthese" className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="synthese" className="font-display text-[1.9rem] leading-tight text-ink">
          Activité du salon
        </h2>
        <div role="group" aria-label="Période" className="flex rounded-[10px] bg-sand/70 p-1">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              type="button"
              aria-pressed={days === p.days}
              onClick={() => setDays(p.days)}
              className="rounded-[8px] px-3.5 py-1.5 text-[13px] font-medium text-cocoa aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {overview.error ? (
        <div className="mt-6">
          <FormMessage>{overview.error}</FormMessage>
        </div>
      ) : null}
      {!data && !overview.error ? (
        <p className="mt-6 text-sm text-muted" aria-busy="true">
          Chargement de la synthèse…
        </p>
      ) : null}

      {data ? (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-[16px] border border-line/80 bg-white/70 px-5 py-6 sm:px-6 lg:grid-cols-4">
            <div className="col-span-2 border-l border-gold-line pl-4">
              <p className="font-display text-[1.9rem] leading-none font-semibold text-ink tabular-nums">
                {formatFcfa(data.revenue.net)}
              </p>
              <p className="mt-1.5 text-[13px] text-cocoa">Chiffre d’affaires encaissé (net)</p>
              <p className="mt-0.5 text-[12px] text-muted">
                {formatFcfa(data.revenue.received)} reçus
                {data.revenue.refunded > 0
                  ? ` · ${formatFcfa(data.revenue.refunded)} remboursés`
                  : ''}
                {data.revenue.byMethod.length > 0
                  ? ` · ${data.revenue.byMethod.map((m) => `${m.label} ${formatFcfa(m.net)}`).join(' · ')}`
                  : ''}
              </p>
            </div>
            <Figure value={String(data.appointments.completed)} label="Prestations terminées" />
            <Figure value={String(data.customersReceived)} label="Clientes reçues" />
            <Figure
              value={String(data.orders.count)}
              label="Commandes reçues"
              hint={
                data.orders.count > 0 ? `${formatFcfa(data.orders.amount)} commandés` : undefined
              }
            />
            <Figure
              value={String(data.appointments.cancelled + data.appointments.noShow)}
              label="Annulations et absences"
              hint={`sur ${data.appointments.scheduled} rendez-vous planifiés`}
            />
            <Figure value={String(data.bookingRequests)} label="Demandes reçues du site" />
            <Figure value={String(data.newCustomers)} label="Nouvelles clientes" />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-[16px] border border-line/80 bg-white/70 px-5 py-5 sm:px-6">
              <DailyColumns data={data} />
            </div>

            <div className="space-y-6">
              <div className="rounded-[16px] border border-line/80 bg-white/70 px-5 py-5 sm:px-6">
                <h3 className="text-[14px] font-medium text-ink">Prestations les plus réalisées</h3>
                {data.topServices.length === 0 ? (
                  <p className="mt-3 text-[14px] text-muted">Aucune prestation terminée.</p>
                ) : (
                  <ol className="mt-4 space-y-3">
                    {data.topServices.map((s) => (
                      <li key={s.label}>
                        <div className="flex justify-between gap-3 text-[13.5px]">
                          <span className="truncate text-ink">{s.label}</span>
                          <span className="font-semibold text-ink tabular-nums">{s.count}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-sand/70" aria-hidden="true">
                          <div
                            className="h-full rounded-full bg-gold-deep/85"
                            style={{ width: `${(s.count / topMax) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="rounded-[16px] border border-line/80 bg-white/70 px-5 py-5 sm:px-6">
                <h3 className="text-[14px] font-medium text-ink">Stock à réapprovisionner</h3>
                {data.lowStock.length === 0 ? (
                  <p className="mt-3 text-[14px] text-muted">
                    Aucun produit sous son seuil d’alerte.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-line/70">
                    {data.lowStock.map((p) => (
                      <li key={p.id} className="flex justify-between gap-3 py-2 text-[13.5px]">
                        <span className="truncate text-ink">{p.name}</span>
                        <span className="text-danger tabular-nums">
                          {p.stock} en stock (seuil {p.threshold})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href="/direction/produits"
                  className="mt-3 inline-block text-[13px] font-medium text-gold-deep underline underline-offset-4"
                >
                  Gérer le stock
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
