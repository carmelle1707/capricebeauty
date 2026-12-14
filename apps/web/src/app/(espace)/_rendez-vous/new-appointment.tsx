'use client';

import type { ServiceCategoryDto, TodayAppointmentDto } from '@caprice/types';
import { DESK_CHANNEL_LABELS, DESK_CHANNELS, type DeskChannel } from '@caprice/validation';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, Field, FormMessage, SelectField, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { useApiResource } from '@/lib/use-api-resource';
import { SlotFields, type SlotValue } from './slot-fields';

const EMPTY = {
  firstName: '',
  lastName: '',
  phone: '',
  channel: 'PHONE' as DeskChannel,
  serviceId: '',
  label: '',
  note: '',
};

/** « Nouveau rendez-vous » : pris par téléphone, sur place ou par message. */
export function NewAppointment({
  date,
  today,
  onCreated,
}: {
  date: string;
  today: string;
  onCreated: (created: TodayAppointmentDto) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [slot, setSlot] = useState<SlotValue>({
    date,
    time: '',
    durationMinutes: '60',
    employeeId: '',
  });
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const catalog = useApiResource<ServiceCategoryDto[]>('/services/catalog');
  const services = (catalog.data ?? [])
    .filter((c) => c.isActive)
    .map((c) => ({ ...c, services: c.services.filter((s) => s.isActive) }))
    .filter((c) => c.services.length > 0);

  function start() {
    setForm(EMPTY);
    setSlot({ date: date < today ? today : date, time: '', durationMinutes: '60', employeeId: '' });
    setError(null);
    setOpen(true);
  }

  function pickService(id: string) {
    const service = services.flatMap((c) => c.services).find((s) => s.id === id);
    setForm({ ...form, serviceId: id });
    if (service?.durationMinutes) {
      setSlot({ ...slot, durationMinutes: String(service.durationMinutes) });
    }
  }

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const created = await api<TodayAppointmentDto>('/appointments', {
        method: 'POST',
        body: {
          firstName: form.firstName,
          lastName: form.lastName || null,
          phone: form.phone,
          channel: form.channel,
          serviceId: form.serviceId || null,
          label: form.serviceId ? null : form.label || null,
          note: form.note || null,
          ...slot,
        },
      });
      setOpen(false);
      onCreated(created);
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
      <Button onClick={start}>Nouveau rendez-vous</Button>
      <Dialog
        open={open}
        title="Nouveau rendez-vous"
        description="Pris par téléphone, sur place ou par message. La fiche cliente est retrouvée par son numéro."
        onClose={() => setOpen(false)}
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
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              error={error?.fieldError('firstName')}
            />
            <Field
              label="Nom (facultatif)"
              autoComplete="off"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              error={error?.fieldError('lastName')}
            />
            <Field
              label="Téléphone"
              type="tel"
              required
              inputMode="tel"
              placeholder="07 00 00 00 00"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={error?.fieldError('phone')}
            />
            <SelectField
              label="Canal"
              value={form.channel}
              onChange={(e) => setForm({ ...form, channel: e.target.value as DeskChannel })}
              error={error?.fieldError('channel')}
            >
              {DESK_CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {DESK_CHANNEL_LABELS[c]}
                </option>
              ))}
            </SelectField>
          </div>

          <SelectField
            label="Prestation"
            value={form.serviceId}
            onChange={(e) => pickService(e.target.value)}
            error={error?.fieldError('serviceId')}
            hint={
              services.length === 0 && catalog.data
                ? 'Le catalogue est vide : décrivez la prestation ci-dessous.'
                : undefined
            }
          >
            <option value="">Autre / à décrire</option>
            {services.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {c.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
          {!form.serviceId ? (
            <Field
              label="Prestation demandée"
              placeholder="Ex. tresses knotless longues"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              error={error?.fieldError('label')}
            />
          ) : null}

          <SlotFields value={slot} onChange={setSlot} error={error} minDate={today} />

          <TextAreaField
            label="Note interne (facultatif)"
            value={form.note}
            maxLength={500}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            error={error?.fieldError('note')}
          />

          {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="quiet" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" pending={pending}>
              Enregistrer le rendez-vous
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
