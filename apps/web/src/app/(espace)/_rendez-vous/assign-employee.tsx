'use client';

import type { EmployeeDto, TodayAppointmentDto } from '@caprice/types';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { EmployeeDot } from '../_personnel/employee-format';

const ASSIGNABLE = ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'];

/**
 * Qui s'occupe du rendez-vous, modifiable dans la ligne du planning tant qu'il n'est ni terminé
 * ni annulé. Un refus du serveur (chevauchement, absence) s'affiche sous la liste.
 */
export function AssignEmployee({
  appointment: a,
  employees,
  onChanged,
}: {
  appointment: TodayAppointmentDto;
  employees: EmployeeDto[];
  onChanged: (updated: TodayAppointmentDto) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ASSIGNABLE.includes(a.status) || employees.length === 0) {
    return a.employee ? (
      <p className="mt-1 flex items-center gap-1.5 text-[14px] text-cocoa">
        <EmployeeDot color={a.employeeColor} />
        {a.employee}
      </p>
    ) : null;
  }

  // Une personne qui a quitté le salon reste affichée sur ses anciens rendez-vous.
  const options =
    a.employeeId && !employees.some((e) => e.id === a.employeeId)
      ? [{ id: a.employeeId, displayName: a.employee ?? '—' }, ...employees]
      : employees;

  async function change(employeeId: string) {
    setPending(true);
    setError(null);
    try {
      onChanged(
        await api<TodayAppointmentDto>(`/appointments/${a.id}/employee`, {
          method: 'PUT',
          body: { employeeId: employeeId || null },
        }),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (err.fieldError('employeeId') ?? err.message)
          : 'Attribution impossible.',
      );
    } finally {
      setPending(false);
    }
  }

  const id = `attrib-${a.id}`;
  return (
    <div className="mt-1 flex flex-col items-start">
      <span className="inline-flex items-center gap-1.5">
        <EmployeeDot color={a.employeeColor} />
        <label htmlFor={id} className="sr-only">
          Qui s’occupe de {a.reference}
        </label>
        <select
          id={id}
          value={a.employeeId ?? ''}
          disabled={pending}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => void change(e.target.value)}
          className="field-sizing-content h-8 max-w-[14rem] rounded-[6px] border border-transparent bg-transparent pr-6 pl-1 text-[14px] text-cocoa hover:border-line focus:border-ink focus:outline-none disabled:opacity-60"
        >
          <option value="">Pas encore attribué</option>
          {options.map((e) => (
            <option key={e.id} value={e.id}>
              {e.displayName}
            </option>
          ))}
        </select>
      </span>
      {error ? (
        <span id={`${id}-err`} role="alert" className="text-[13px] text-danger">
          {error}
        </span>
      ) : null}
    </div>
  );
}
