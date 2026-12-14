'use client';

import type { BookingRequestDto, TodayAppointmentDto } from '@caprice/types';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { SlotFields, type SlotValue } from './slot-fields';

/**
 * « Planifier » une demande du site : la réception saisit le créneau convenu avec la cliente
 * (par téléphone ou WhatsApp). Rien n'est envoyé à la cliente automatiquement.
 */
export function ScheduleRequest({
  request,
  today,
  onScheduled,
}: {
  request: BookingRequestDto;
  today: string;
  onScheduled: (appointment: TodayAppointmentDto) => void;
}) {
  const [open, setOpen] = useState(false);
  const wished =
    request.requestedDate && request.requestedDate >= today ? request.requestedDate : today;
  const [slot, setSlot] = useState<SlotValue>({
    date: wished,
    time: '',
    durationMinutes: String(request.durationMinutes ?? 60),
    employeeId: '',
  });
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const appointment = await api<TodayAppointmentDto>(`/appointments/${request.id}/schedule`, {
        method: 'POST',
        body: slot,
      });
      setOpen(false);
      onScheduled(appointment);
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Enregistrement impossible.'),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button className="!h-9 !px-4" onClick={() => setOpen(true)}>
        Planifier
      </Button>
      <Dialog
        open={open}
        title="Planifier la demande"
        description={`${request.reference} · ${request.subject}. Saisissez le créneau convenu avec la cliente.`}
        onClose={() => setOpen(false)}
      >
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <SlotFields value={slot} onChange={setSlot} error={error} minDate={today} />
          {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="quiet" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" pending={pending}>
              Confirmer le rendez-vous
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
