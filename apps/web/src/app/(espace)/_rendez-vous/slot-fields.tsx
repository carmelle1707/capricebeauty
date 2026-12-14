'use client';

import type { EmployeeDto } from '@caprice/types';
import { Field, SelectField } from '@/components/ui/form';
import type { ApiError } from '@/lib/api';
import { useApiResource } from '@/lib/use-api-resource';

export interface SlotValue {
  date: string;
  time: string;
  durationMinutes: string;
  /** '' : pas encore attribué. */
  employeeId: string;
}

/** Personnel en activité, pour les listes de choix du planning. */
export function useActiveEmployees() {
  return useApiResource<EmployeeDto[]>('/employees?active=1');
}

/** Jour, heure (heure du salon), durée et employée d'un rendez-vous. */
export function SlotFields({
  value,
  onChange,
  error,
  minDate,
}: {
  value: SlotValue;
  onChange: (next: SlotValue) => void;
  error: ApiError | null;
  minDate: string;
}) {
  const employees = useActiveEmployees();
  const list = employees.data ?? [];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1.3fr_1fr_1fr]">
        <Field
          label="Date"
          type="date"
          required
          min={minDate}
          value={value.date}
          onChange={(e) => onChange({ ...value, date: e.target.value })}
          error={error?.fieldError('date')}
        />
        <Field
          label="Heure"
          type="time"
          required
          step={300}
          value={value.time}
          onChange={(e) => onChange({ ...value, time: e.target.value })}
          error={error?.fieldError('time')}
        />
        <Field
          label="Durée (min)"
          type="number"
          required
          min={15}
          max={720}
          step={15}
          inputMode="numeric"
          value={value.durationMinutes}
          onChange={(e) => onChange({ ...value, durationMinutes: e.target.value })}
          error={error?.fieldError('durationMinutes')}
        />
      </div>
      {list.length > 0 ? (
        <SelectField
          label="Qui s’en occupe"
          value={value.employeeId}
          onChange={(e) => onChange({ ...value, employeeId: e.target.value })}
          error={error?.fieldError('employeeId')}
          hint="Une même personne ne peut pas avoir deux rendez-vous en même temps."
        >
          <option value="">Pas encore attribué</option>
          {list.map((e) => (
            <option key={e.id} value={e.id}>
              {e.displayName}
              {e.jobTitle ? ` · ${e.jobTitle}` : ''}
            </option>
          ))}
        </SelectField>
      ) : null}
    </div>
  );
}
