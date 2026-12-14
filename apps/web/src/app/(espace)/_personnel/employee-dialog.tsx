'use client';

import type { EmployeeDto } from '@caprice/types';
import { EMPLOYEE_COLORS } from '@caprice/validation';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, CheckboxField, Field, FormMessage, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatPhone } from '@/lib/format';

function initial(e?: EmployeeDto) {
  return {
    firstName: e?.firstName ?? '',
    lastName: e?.lastName ?? '',
    displayName: e && e.displayName !== e.firstName ? e.displayName : '',
    phone: e?.phoneE164 ? formatPhone(e.phoneE164) : '',
    jobTitle: e?.jobTitle ?? '',
    color: e?.color ?? '',
    hiredOn: e?.hiredOn ?? '',
    notes: e?.notes ?? '',
    isActive: e?.isActive ?? true,
  };
}

/** Création ou modification d'une fiche du personnel (direction uniquement). */
export function EmployeeDialog({
  employee,
  taken,
  onClose,
  onSaved,
}: {
  employee?: EmployeeDto;
  /** Couleurs déjà portées par d'autres personnes en activité. */
  taken: Map<string, string>;
  onClose: () => void;
  onSaved: (saved: EmployeeDto) => void;
}) {
  const [form, setForm] = useState(() => initial(employee));
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const saved = await api<EmployeeDto>(employee ? `/employees/${employee.id}` : '/employees', {
        method: employee ? 'PUT' : 'POST',
        body: {
          firstName: form.firstName,
          lastName: form.lastName || null,
          displayName: form.displayName || null,
          phone: form.phone || null,
          jobTitle: form.jobTitle || null,
          color: form.color || null,
          hiredOn: form.hiredOn || null,
          notes: form.notes || null,
          isActive: form.isActive,
        },
      });
      onSaved(saved);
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
      title={employee ? `Modifier la fiche de ${employee.displayName}` : 'Ajouter au personnel'}
      description={
        employee
          ? undefined
          : 'Une fiche par personne qui réalise des prestations. Elle n’a pas besoin de compte de connexion.'
      }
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
            label="Prénom"
            required
            autoComplete="off"
            value={form.firstName}
            onChange={(e) => set({ firstName: e.target.value })}
            error={error?.fieldError('firstName')}
          />
          <Field
            label="Nom (facultatif)"
            autoComplete="off"
            value={form.lastName}
            onChange={(e) => set({ lastName: e.target.value })}
            error={error?.fieldError('lastName')}
          />
          <Field
            label="Nom sur le planning (facultatif)"
            hint="Si deux personnes ont le même prénom. Sinon, le prénom."
            maxLength={30}
            value={form.displayName}
            onChange={(e) => set({ displayName: e.target.value })}
            error={error?.fieldError('displayName')}
          />
          <Field
            label="Poste (facultatif)"
            placeholder="Ex. coiffeuse, onglerie"
            value={form.jobTitle}
            onChange={(e) => set({ jobTitle: e.target.value })}
            error={error?.fieldError('jobTitle')}
          />
          <Field
            label="Téléphone (facultatif)"
            type="tel"
            inputMode="tel"
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value })}
            error={error?.fieldError('phone')}
          />
          <Field
            label="Arrivée au salon (facultatif)"
            type="date"
            value={form.hiredOn}
            onChange={(e) => set({ hiredOn: e.target.value })}
            error={error?.fieldError('hiredOn')}
          />
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-ink">Couleur sur le planning</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[{ value: '', label: 'Aucune' }, ...EMPLOYEE_COLORS].map((c) => {
              const usedBy = c.value ? taken.get(c.value) : undefined;
              const checked = form.color === c.value;
              return (
                <label
                  key={c.label}
                  className={`flex cursor-pointer items-center gap-2 rounded-[3px] border px-2.5 py-1.5 text-[13px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ink ${
                    checked
                      ? 'border-ink bg-white text-ink'
                      : 'border-line text-cocoa hover:border-cocoa/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="color"
                    className="sr-only"
                    checked={checked}
                    onChange={() => set({ color: c.value })}
                  />
                  <span
                    aria-hidden="true"
                    className={`size-3.5 rounded-full ${c.value ? '' : 'border border-cocoa/40'}`}
                    style={c.value ? { backgroundColor: c.value } : undefined}
                  />
                  {c.label}
                  {usedBy ? <span className="text-muted">· {usedBy}</span> : null}
                </label>
              );
            })}
          </div>
          {error?.fieldError('color') ? (
            <p className="mt-1.5 text-[13px] text-danger">{error.fieldError('color')}</p>
          ) : null}
        </fieldset>

        <TextAreaField
          label="Notes (facultatif)"
          hint="Spécialités, jours habituels… Visibles par la réception."
          maxLength={500}
          value={form.notes}
          onChange={(e) => set({ notes: e.target.value })}
          error={error?.fieldError('notes')}
        />

        {employee ? (
          <CheckboxField
            label="Fait partie du personnel en activité"
            hint="Décochez quand la personne quitte le salon : sa fiche et son historique restent."
            checked={form.isActive}
            onChange={(e) => set({ isActive: e.target.checked })}
          />
        ) : null}

        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" pending={pending}>
            {employee ? 'Enregistrer' : 'Ajouter'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
