'use client';

import { Field } from '@/components/ui/form';
import type { ApiError } from '@/lib/api';

export interface SlotValue {
  date: string;
  time: string;
  durationMinutes: string;
}

/** Jour, heure (heure du salon) et durée d'un rendez-vous. */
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
  return (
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
  );
}
