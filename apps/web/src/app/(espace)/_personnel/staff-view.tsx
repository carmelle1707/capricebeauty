'use client';

import type { AbsenceCreatedDto, EmployeeDto } from '@caprice/types';
import { salonClock } from '@caprice/validation';
import { useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatPhone, SALON_TIMEZONE } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useApiResource } from '@/lib/use-api-resource';
import { AbsenceDialog } from './absence-dialog';
import { EmployeeDialog } from './employee-dialog';
import { absenceLabel, EmployeeDot } from './employee-format';

type Modal = { kind: 'create' } | { kind: 'edit' | 'absence'; employee: EmployeeDto } | null;

const reassignTime = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: SALON_TIMEZONE,
});

/**
 * Personnel du salon : qui réalise les prestations, sa couleur sur le planning, ses absences.
 * La direction gère les fiches ; la réception signale les absences.
 */
export function StaffView() {
  const list = useApiResource<EmployeeDto[]>('/employees');
  const { state } = useSession();
  const owner = state.status === 'authenticated' && state.user.role === 'OWNER';
  const [modal, setModal] = useState<Modal>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'info'; text: string } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const today = salonClock(new Date(), SALON_TIMEZONE).date;
  const employees = list.data ?? [];
  const active = employees.filter((e) => e.isActive);
  const former = employees.filter((e) => !e.isActive);

  function replace(saved: EmployeeDto) {
    const exists = employees.some((e) => e.id === saved.id);
    list.setData(
      exists ? employees.map((e) => (e.id === saved.id ? saved : e)) : [...employees, saved],
    );
  }

  function absenceSaved(result: AbsenceCreatedDto) {
    setModal(null);
    replace(result.employee);
    const n = result.toReassign.length;
    setNotice(
      n === 0
        ? { tone: 'success', text: `Absence de ${result.employee.displayName} enregistrée.` }
        : {
            tone: 'info',
            text: `Absence enregistrée. ${result.employee.displayName} avait ${n} rendez-vous sur ces jours : attribuez-les à quelqu’un d’autre dans « Rendez-vous » (${result.toReassign
              .map((a) => `${a.reference}, ${reassignTime.format(new Date(a.startAt))}`)
              .join(' ; ')}).`,
          },
    );
  }

  async function removeAbsence(employee: EmployeeDto, absenceId: string) {
    setFailure(null);
    setNotice(null);
    try {
      replace(
        await api<EmployeeDto>(`/employees/${employee.id}/absences/${absenceId}`, {
          method: 'DELETE',
        }),
      );
      setNotice({ tone: 'success', text: `Absence de ${employee.displayName} retirée.` });
    } catch (err) {
      setFailure(err instanceof ApiError ? err.message : 'Suppression impossible.');
    }
  }

  const taken = new Map(
    active.filter((e) => e.color).map((e) => [e.color!, e.displayName] as const),
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.4rem] leading-tight text-ink">Personnel</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
            {owner
              ? 'Les personnes qui réalisent les prestations. Chacune a sa couleur sur le planning ; une même personne ne peut pas avoir deux rendez-vous en même temps.'
              : 'Qui travaille au salon. Signalez ici une absence : aucun rendez-vous ne pourra lui être attribué ces jours-là.'}
          </p>
        </div>
        {owner ? (
          <Button
            onClick={() => {
              setNotice(null);
              setModal({ kind: 'create' });
            }}
          >
            Ajouter au personnel
          </Button>
        ) : null}
      </div>

      <div className="mt-6 space-y-4">
        {notice ? <FormMessage tone={notice.tone}>{notice.text}</FormMessage> : null}
        {failure ? <FormMessage>{failure}</FormMessage> : null}
        {list.error ? <FormMessage>{list.error}</FormMessage> : null}
        {!list.data && !list.error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement du personnel…
          </p>
        ) : null}
        {list.data && employees.length === 0 ? (
          <p className="rounded-[12px] border border-line/80 bg-white/60 px-5 py-6 text-[15px] text-cocoa">
            {owner
              ? 'Aucune fiche pour l’instant. Ajoutez les personnes qui réalisent les prestations pour pouvoir leur attribuer des rendez-vous.'
              : 'Aucune fiche pour l’instant : la direction ajoute le personnel.'}
          </p>
        ) : null}
      </div>

      {active.length > 0 ? (
        <ul className="mt-6 divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/70">
          {active.map((e) => (
            <StaffRow
              key={e.id}
              employee={e}
              owner={owner}
              onEdit={() => {
                setNotice(null);
                setModal({ kind: 'edit', employee: e });
              }}
              onAbsence={() => {
                setNotice(null);
                setModal({ kind: 'absence', employee: e });
              }}
              onRemoveAbsence={(id) => void removeAbsence(e, id)}
            />
          ))}
        </ul>
      ) : null}

      {former.length > 0 ? (
        <section aria-labelledby="anciens" className="mt-10">
          <h2 id="anciens" className="font-display text-[1.45rem] text-ink">
            Ne travaillent plus au salon
          </h2>
          <ul className="mt-3 divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/50">
            {former.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6"
              >
                <span className="text-[15px] text-cocoa">
                  {[e.firstName, e.lastName].filter(Boolean).join(' ')}
                  {e.jobTitle ? <span className="text-muted"> · {e.jobTitle}</span> : null}
                </span>
                {owner ? (
                  <Button
                    variant="quiet"
                    className="!h-9"
                    aria-label={`Modifier la fiche de ${e.displayName}`}
                    onClick={() => setModal({ kind: 'edit', employee: e })}
                  >
                    Modifier
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {modal?.kind === 'create' || modal?.kind === 'edit' ? (
        <EmployeeDialog
          employee={modal.kind === 'edit' ? modal.employee : undefined}
          taken={
            new Map(
              [...taken].filter(([, name]) =>
                modal.kind === 'edit' ? name !== modal.employee.displayName : true,
              ),
            )
          }
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            setModal(null);
            replace(saved);
            setNotice({ tone: 'success', text: `Fiche de ${saved.displayName} enregistrée.` });
          }}
        />
      ) : null}
      {modal?.kind === 'absence' ? (
        <AbsenceDialog
          employee={modal.employee}
          today={today}
          onClose={() => setModal(null)}
          onSaved={absenceSaved}
        />
      ) : null}
    </div>
  );
}

function StaffRow({
  employee: e,
  owner,
  onEdit,
  onAbsence,
  onRemoveAbsence,
}: {
  employee: EmployeeDto;
  owner: boolean;
  onEdit: () => void;
  onAbsence: () => void;
  onRemoveAbsence: (absenceId: string) => void;
}) {
  const fullName = [e.firstName, e.lastName].filter(Boolean).join(' ');
  return (
    <li className="grid gap-x-6 gap-y-3 px-5 py-4 sm:px-6 md:grid-cols-[1fr_auto] md:items-start">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <EmployeeDot color={e.color} />
          <span className="text-[15.5px] font-medium text-ink">{e.displayName}</span>
          {fullName !== e.displayName ? (
            <span className="text-[14px] text-cocoa">{fullName}</span>
          ) : null}
          {e.jobTitle ? <span className="text-[14px] text-muted">· {e.jobTitle}</span> : null}
        </p>
        <p className="mt-0.5 text-[13.5px] text-cocoa">
          {e.phoneE164 ? (
            <a href={`tel:${e.phoneE164}`} className="tabular-nums hover:text-ink">
              {formatPhone(e.phoneE164)}
            </a>
          ) : null}
          {e.phoneE164 ? ' · ' : ''}
          {e.upcomingAppointments === 0
            ? 'Aucun rendez-vous à venir'
            : `${e.upcomingAppointments} rendez-vous à venir`}
        </p>
        {e.notes ? (
          <p className="mt-1 text-[13.5px] whitespace-pre-line text-muted">{e.notes}</p>
        ) : null}
        {e.absences.length > 0 ? (
          <ul className="mt-2 space-y-1" aria-label={`Absences de ${e.displayName}`}>
            {e.absences.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 text-[13.5px] text-ink">
                <span className="rounded-full bg-sand px-2.5 py-0.5">
                  Absente {absenceLabel(a)}
                  {a.reason ? ` · ${a.reason}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAbsence(a.id)}
                  aria-label={`Retirer l’absence ${absenceLabel(a)} de ${e.displayName}`}
                  className="text-[13px] text-cocoa underline-offset-4 hover:text-ink hover:underline"
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        <Button
          variant="quiet"
          className="!h-9"
          aria-label={`Signaler une absence de ${e.displayName}`}
          onClick={onAbsence}
        >
          Signaler une absence
        </Button>
        {owner ? (
          <Button
            variant="quiet"
            className="!h-9"
            aria-label={`Modifier la fiche de ${e.displayName}`}
            onClick={onEdit}
          >
            Modifier
          </Button>
        ) : null}
      </div>
    </li>
  );
}
