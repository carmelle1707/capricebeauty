'use client';

import type { OpeningHourDto } from '@caprice/types';
import { openingHoursSchema } from '@caprice/validation';
import { type FormEvent, useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

type DayMode = 'unset' | 'open' | 'closed' | 'on-request';

interface DayDraft {
  weekday: number;
  mode: DayMode;
  open: string;
  close: string;
}

const MODE_LABELS: Record<DayMode, string> = {
  unset: 'Non renseigné',
  open: 'Ouvert',
  closed: 'Fermé',
  'on-request': 'Sur rendez-vous',
};

function toTime(minute: number | null): string {
  if (minute === null) return '';
  const h = Math.floor(minute / 60);
  return `${String(h).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

function toMinute(time: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function toDraft(day: OpeningHourDto): DayDraft {
  let mode: DayMode = 'unset';
  if (day.isClosed) mode = 'closed';
  else if (day.isOnRequest) mode = 'on-request';
  else if (day.openMinute !== null) mode = 'open';
  return {
    weekday: day.weekday,
    mode,
    open: toTime(day.openMinute),
    close: toTime(day.closeMinute),
  };
}

function toDto(draft: DayDraft): OpeningHourDto {
  const hours = draft.mode === 'open';
  return {
    weekday: draft.weekday,
    isClosed: draft.mode === 'closed',
    isOnRequest: draft.mode === 'on-request',
    openMinute: hours ? toMinute(draft.open) : null,
    closeMinute: hours ? toMinute(draft.close) : null,
  };
}

/** Semaine type : envoyée en entier (les 7 jours) pour rester cohérente. */
export function OpeningHoursEditor({
  hours,
  onSaved,
}: {
  hours: OpeningHourDto[];
  onSaved: (hours: OpeningHourDto[]) => void;
}) {
  const [days, setDays] = useState<DayDraft[]>(() =>
    [1, 2, 3, 4, 5, 6, 7].map((weekday) =>
      toDraft(
        hours.find((h) => h.weekday === weekday) ?? {
          weekday,
          isClosed: false,
          isOnRequest: false,
          openMinute: null,
          closeMinute: null,
        },
      ),
    ),
  );
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dayErrors, setDayErrors] = useState<Record<number, string>>({});

  function update(weekday: number, patch: Partial<DayDraft>) {
    setSaved(false);
    setDays((prev) => prev.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);

    // Un jour « ouvert » sans heures complètes n'a pas de sens : on le signale avant l'envoi.
    const missing: Record<number, string> = {};
    for (const d of days) {
      if (d.mode === 'open' && (!d.open || !d.close)) {
        missing[d.weekday] = 'Indiquez l’heure d’ouverture et de fermeture.';
      }
    }
    const payload = days.map(toDto);
    const parsed = openingHoursSchema.safeParse(payload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const index = issue.path[0];
        if (typeof index === 'number') missing[index + 1] ??= issue.message;
      }
    }
    if (Object.keys(missing).length > 0 || !parsed.success) {
      setDayErrors(missing);
      return;
    }

    setDayErrors({});
    setError(null);
    setPending(true);
    try {
      const result = await api<OpeningHourDto[]>('/settings/opening-hours', {
        method: 'PUT',
        body: parsed.data,
      });
      onSaved(result);
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      id="horaires"
      aria-labelledby="horaires-titre"
      className="grid scroll-mt-28 gap-6 border-t border-line py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12"
    >
      <div>
        <h2 id="horaires-titre" className="font-display text-[1.65rem] leading-tight text-ink">
          Horaires
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Semaine habituelle du salon, à l’heure d’Abidjan, affichée sur le site public. Un jour «
          non renseigné » n’y apparaît pas.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="max-w-xl">
        {error ? (
          <div className="mb-5">
            <FormMessage>{error}</FormMessage>
          </div>
        ) : null}

        <ul className="divide-y divide-line border-y border-line">
          {days.map((day) => {
            const label = WEEKDAYS[day.weekday - 1]!;
            const errorId = `jour-${day.weekday}-erreur`;
            const dayError = dayErrors[day.weekday];
            return (
              <li key={day.weekday} className="py-4">
                <fieldset aria-describedby={dayError ? errorId : undefined}>
                  <legend className="sr-only">{label}</legend>
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[6.5rem_11rem_minmax(0,1fr)]">
                    <span aria-hidden className="text-[15px] font-medium text-ink">
                      {label}
                    </span>
                    <select
                      aria-label={`${label} : statut`}
                      value={day.mode}
                      onChange={(e) => update(day.weekday, { mode: e.target.value as DayMode })}
                      className="h-10 w-full rounded-[3px] border border-line bg-white/70 px-2.5 text-sm text-ink hover:border-cocoa/40 focus:border-ink focus:outline-none"
                    >
                      {(Object.keys(MODE_LABELS) as DayMode[]).map((mode) => (
                        <option key={mode} value={mode}>
                          {MODE_LABELS[mode]}
                        </option>
                      ))}
                    </select>
                    {day.mode === 'open' ? (
                      <div className="col-start-2 flex items-center gap-2 sm:col-start-3">
                        <input
                          type="time"
                          step={300}
                          aria-label={`${label} : ouverture`}
                          aria-invalid={dayError ? true : undefined}
                          value={day.open}
                          onChange={(e) => update(day.weekday, { open: e.target.value })}
                          className="h-10 w-full min-w-0 rounded-[3px] border border-line bg-white/70 px-2 text-sm text-ink focus:border-ink focus:outline-none aria-invalid:border-danger"
                        />
                        <span aria-hidden className="text-muted">
                          –
                        </span>
                        <input
                          type="time"
                          step={300}
                          aria-label={`${label} : fermeture`}
                          aria-invalid={dayError ? true : undefined}
                          value={day.close}
                          onChange={(e) => update(day.weekday, { close: e.target.value })}
                          className="h-10 w-full min-w-0 rounded-[3px] border border-line bg-white/70 px-2 text-sm text-ink focus:border-ink focus:outline-none aria-invalid:border-danger"
                        />
                      </div>
                    ) : null}
                  </div>
                  {dayError ? (
                    <p id={errorId} className="mt-2 text-[13px] text-danger sm:pl-[7.5rem]">
                      {dayError}
                    </p>
                  ) : null}
                </fieldset>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center gap-4 pt-6">
          <Button type="submit" pending={pending}>
            {pending ? 'Enregistrement…' : 'Enregistrer les horaires'}
          </Button>
          <p role="status" className="text-sm text-success">
            {saved ? 'Horaires enregistrés.' : ''}
          </p>
        </div>
      </form>
    </section>
  );
}
