'use client';

import type { AbsenceCreatedDto, EmployeeDto } from '@caprice/types';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, Field, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';

/** Signaler une absence sur des journées entières (congé, maladie, formation). */
export function AbsenceDialog({
  employee,
  today,
  onClose,
  onSaved,
}: {
  employee: EmployeeDto;
  today: string;
  onClose: () => void;
  onSaved: (result: AbsenceCreatedDto) => void;
}) {
  const [form, setForm] = useState({ startDate: today, endDate: today, reason: '' });
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      onSaved(
        await api<AbsenceCreatedDto>(`/employees/${employee.id}/absences`, {
          method: 'POST',
          body: {
            startDate: form.startDate,
            endDate: form.endDate,
            reason: form.reason || null,
          },
        }),
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Enregistrement impossible.'),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title={`Absence de ${employee.displayName}`}
      description="Journées entières. Pendant l’absence, aucun rendez-vous ne pourra lui être attribué."
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Premier jour"
            type="date"
            required
            min={today}
            value={form.startDate}
            onChange={(e) =>
              setForm({
                ...form,
                startDate: e.target.value,
                endDate: form.endDate < e.target.value ? e.target.value : form.endDate,
              })
            }
            error={error?.fieldError('startDate')}
          />
          <Field
            label="Dernier jour"
            type="date"
            required
            min={form.startDate || today}
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            error={error?.fieldError('endDate')}
          />
        </div>
        <Field
          label="Motif (facultatif)"
          placeholder="Ex. congé, maladie, formation"
          maxLength={200}
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          error={error?.fieldError('reason')}
        />
        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" pending={pending}>
            Enregistrer l’absence
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
