'use client';

import type { AppointmentStatus, TodayAppointmentDto } from '@caprice/types';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, FormMessage, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';

type Target = 'CHECKED_IN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

/** Étape suivante proposée en premier, puis les sorties possibles (miroir des règles de l'API). */
const ACTIONS: Record<AppointmentStatus, { status: Target; label: string }[]> = {
  REQUESTED: [{ status: 'CANCELLED', label: 'Refuser' }],
  CONFIRMED: [
    { status: 'CHECKED_IN', label: 'Arrivée' },
    { status: 'NO_SHOW', label: 'Absente' },
    { status: 'CANCELLED', label: 'Annuler' },
  ],
  CHECKED_IN: [
    { status: 'IN_PROGRESS', label: 'Commencer' },
    { status: 'CANCELLED', label: 'Annuler' },
  ],
  IN_PROGRESS: [{ status: 'COMPLETED', label: 'Terminer' }],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

/** Boutons de changement de statut d'un rendez-vous ; l'annulation demande un motif. */
export function StatusActions({
  appointment,
  onChanged,
}: {
  appointment: Pick<TodayAppointmentDto, 'id' | 'status' | 'reference'>;
  onChanged: (updated: TodayAppointmentDto) => void;
}) {
  const [pending, setPending] = useState<Target | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const actions = ACTIONS[appointment.status];
  if (actions.length === 0) return null;

  async function send(status: Target, motive?: string) {
    setPending(status);
    setError(null);
    try {
      const updated = await api<TodayAppointmentDto>(`/appointments/${appointment.id}/status`, {
        method: 'POST',
        body: { status, reason: motive ?? null },
      });
      setCancelOpen(false);
      setReason('');
      onChanged(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Action impossible.'));
    } finally {
      setPending(null);
    }
  }

  const [primary, ...others] = actions;
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-1 gap-y-1">
      {primary!.status !== 'CANCELLED' ? (
        <Button
          className="!h-9 !px-4"
          pending={pending === primary!.status}
          onClick={() => void send(primary!.status)}
          aria-label={`${primary!.label} : ${appointment.reference}`}
        >
          {primary!.label}
        </Button>
      ) : null}
      {(primary!.status === 'CANCELLED' ? actions : others).map((a) =>
        a.status === 'CANCELLED' ? (
          <Button
            key={a.status}
            variant="danger-quiet"
            onClick={() => setCancelOpen(true)}
            aria-label={`${a.label} : ${appointment.reference}`}
          >
            {a.label}
          </Button>
        ) : (
          <Button
            key={a.status}
            variant="quiet"
            pending={pending === a.status}
            onClick={() => void send(a.status)}
            aria-label={`${a.label} : ${appointment.reference}`}
          >
            {a.label}
          </Button>
        ),
      )}
      {error && !cancelOpen ? (
        <p role="alert" className="w-full text-right text-[13px] text-danger">
          {error.message}
        </p>
      ) : null}

      <Dialog
        open={cancelOpen}
        title={appointment.status === 'REQUESTED' ? 'Refuser la demande' : 'Annuler le rendez-vous'}
        description={`${appointment.reference} · le motif est enregistré dans l’historique.`}
        onClose={() => setCancelOpen(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send('CANCELLED', reason);
          }}
          className="space-y-5"
        >
          <TextAreaField
            label="Motif"
            required
            minLength={3}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={error?.fieldError('reason')}
          />
          {error && !error.fieldError('reason') ? <FormMessage>{error.message}</FormMessage> : null}
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="quiet" onClick={() => setCancelOpen(false)}>
              Retour
            </Button>
            <Button type="submit" variant="danger" pending={pending === 'CANCELLED'}>
              Confirmer l’annulation
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
