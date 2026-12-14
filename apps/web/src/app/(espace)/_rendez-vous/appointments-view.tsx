'use client';

import {
  APPOINTMENT_STATUS_LABELS,
  type DayAppointmentsDto,
  type EmployeeDto,
  SETTLEMENT_LABELS,
  type TodayAppointmentDto,
} from '@caprice/types';
import { addDays } from '@caprice/validation';
import Link from 'next/link';
import { useState } from 'react';
import { FormMessage } from '@/components/ui/form';
import { formatPhone } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { useSession } from '@/lib/session';
import { useApiResource } from '@/lib/use-api-resource';
import { STATUS_TONE } from '../_accueil/status-tone';
import { EmployeeDot } from '../_personnel/employee-format';
import { usePaymentMethods } from '../_caisse/payment-dialogs';
import { AssignEmployee } from './assign-employee';
import { MoneyActions } from './money-actions';
import { NewAppointment } from './new-appointment';
import { useActiveEmployees } from './slot-fields';
import { StatusActions } from './status-actions';

function dayTitle(date: string, today: string): string {
  const label = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
  if (date === today) return `Aujourd’hui, ${label}`;
  if (date === addDays(today, 1)) return `Demain, ${label}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function range(a: TodayAppointmentDto, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone });
  if (!a.startAt) return '—';
  return a.endAt
    ? `${fmt.format(new Date(a.startAt))} – ${fmt.format(new Date(a.endAt))}`
    : fmt.format(new Date(a.startAt));
}

/** Filtre du planning par personne : le planning de chacune, ou ce qui reste à attribuer. */
function WhoFilter({
  employees,
  value,
  onChange,
}: {
  employees: EmployeeDto[];
  value: string;
  onChange: (next: string) => void;
}) {
  const options = [
    { id: '', label: 'Tout le monde', color: undefined },
    ...employees.map((e) => ({ id: e.id, label: e.displayName, color: e.color })),
    { id: 'none', label: 'Pas encore attribués', color: undefined },
  ];
  return (
    <div role="group" aria-label="Afficher le planning de" className="mb-4 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id || 'all'}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] border px-3 text-[13px] transition-colors ${
            value === o.id
              ? 'border-ink bg-ink text-cream'
              : 'border-line bg-white/60 text-cocoa hover:border-cocoa/50'
          }`}
        >
          {o.color !== undefined ? <EmployeeDot color={o.color} /> : null}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Planning du jour de la réception : rendez-vous planifiés d'une journée, avec leur parcours
 * (arrivée, début, fin, annulation, absence). Les demandes du site se planifient depuis « Demandes ».
 */
export function AppointmentsView() {
  const [date, setDate] = useState<string | null>(null);
  const day = useApiResource<DayAppointmentsDto>(
    date ? `/appointments?date=${date}` : '/appointments',
  );
  const data = day.data;
  const current = date ?? data?.date ?? null;
  const methods = usePaymentMethods();
  const { state } = useSession();
  const owner = state.status === 'authenticated' && state.user.role === 'OWNER';
  const [notice, setNotice] = useState<string | null>(null);
  const staff = useActiveEmployees();
  const employees = staff.data ?? [];
  /** '' : tout le monde ; 'none' : pas encore attribués ; sinon l'identifiant de l'employée. */
  const [who, setWho] = useState('');
  const shown = (data?.appointments ?? []).filter((a) =>
    who === '' ? true : who === 'none' ? !a.employeeId : a.employeeId === who,
  );

  function replace(updated: TodayAppointmentDto) {
    if (!data) return;
    day.setData({
      ...data,
      appointments: data.appointments.map((a) => (a.id === updated.id ? updated : a)),
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.4rem] leading-tight text-ink">Rendez-vous</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
            Rendez-vous confirmés d’une journée. Les demandes du site se planifient depuis «
            Demandes ».
          </p>
        </div>
        {data ? (
          <NewAppointment
            date={current!}
            today={data.today}
            onCreated={(created) => {
              const createdDay = created.startAt?.slice(0, 10);
              if (createdDay && createdDay !== current) setDate(createdDay);
              else void day.reload();
            }}
          />
        ) : null}
      </div>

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
            onClick={() => setDate(addDays(current, 1))}
            className="inline-flex h-9 items-center rounded-[8px] px-3 text-[14px] text-cocoa hover:bg-sand"
          >
            Lendemain →
          </button>
          <div className="flex w-full justify-center gap-2 sm:w-auto">
            {current !== data.today ? (
              <button
                type="button"
                onClick={() => setDate(data.today)}
                className="inline-flex h-9 items-center rounded-[8px] border border-line px-3 text-[13px] font-medium text-ink hover:bg-sand"
              >
                Aujourd’hui
              </button>
            ) : null}
            <label className="sr-only" htmlFor="jour">
              Aller au jour
            </label>
            <input
              id="jour"
              type="date"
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
            Chargement du planning…
          </p>
        ) : null}
        {data?.appointments.length === 0 ? (
          <p className="rounded-[12px] border border-line/80 bg-white/60 px-5 py-6 text-[15px] text-cocoa">
            Aucun rendez-vous ce jour-là.
          </p>
        ) : null}
      </div>

      {data && data.appointments.length > 0 && employees.length > 0 ? (
        <WhoFilter employees={employees} value={who} onChange={setWho} />
      ) : null}
      {data && data.appointments.length > 0 && shown.length === 0 ? (
        <p className="rounded-[12px] border border-line/80 bg-white/60 px-5 py-6 text-[15px] text-cocoa">
          Aucun rendez-vous pour cette sélection ce jour-là.
        </p>
      ) : null}

      {data && shown.length > 0 ? (
        <ul className="divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/70">
          {shown.map((a) => {
            const name = [a.customer.firstName, a.customer.lastName].filter(Boolean).join(' ');
            const closed = ['CANCELLED', 'NO_SHOW'].includes(a.status);
            return (
              <li
                key={a.id}
                className={`grid gap-x-6 gap-y-3 px-5 py-4 sm:px-6 md:grid-cols-[7.5rem_1fr_auto] md:items-center ${
                  closed ? 'opacity-60' : ''
                }`}
              >
                <span className="text-[15px] font-semibold text-ink tabular-nums">
                  {range(a, data.timeZone)}
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link
                      href={`${owner ? '/direction' : '/reception'}/clientes/${a.customer.id}`}
                      className="text-[15.5px] font-medium text-ink underline-offset-4 hover:underline"
                    >
                      {name}
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_TONE[a.status]}`}
                    >
                      {APPOINTMENT_STATUS_LABELS[a.status]}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[14px] text-cocoa">
                    {a.subject}
                    <span className="text-muted"> · {a.reference}</span>
                  </p>
                  <AssignEmployee appointment={a} employees={employees} onChanged={replace} />
                  {a.depositPaid > 0 || a.sale ? (
                    <p className="text-[13px] text-cocoa">
                      {a.depositPaid > 0 ? `Acompte ${formatFcfa(a.depositPaid)}` : ''}
                      {a.depositPaid > 0 && a.sale ? ' · ' : ''}
                      {a.sale
                        ? `Ticket ${a.sale.number} · ${SETTLEMENT_LABELS[a.sale.settlementStatus]}`
                        : ''}
                    </p>
                  ) : null}
                  {a.customer.phoneE164 ? (
                    <a
                      href={`tel:${a.customer.phoneE164}`}
                      className="text-[13px] text-muted tabular-nums hover:text-ink"
                    >
                      {formatPhone(a.customer.phoneE164)}
                    </a>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-x-1 gap-y-1">
                  <StatusActions appointment={a} onChanged={replace} />
                  <MoneyActions
                    appointment={a}
                    methods={methods.active}
                    owner={owner}
                    onChanged={(message) => {
                      setNotice(message);
                      void day.reload();
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
