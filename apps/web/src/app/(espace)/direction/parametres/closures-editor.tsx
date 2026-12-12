'use client';

import type { ClosureDayDto } from '@caprice/types';
import { closureDaySchema } from '@caprice/validation';
import { type FormEvent, useState } from 'react';
import { Button, Field, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatCalendarDate } from '@/lib/format';

function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
}

/** Jours de fermeture exceptionnelle (fêtes, congés…), affichés sur le site tant qu'ils sont à venir. */
export function ClosuresEditor({
  closures,
  timezone,
  onChange,
}: {
  closures: ClosureDayDto[];
  timezone: string;
  onChange: (closures: ClosureDayDto[]) => void;
}) {
  const [pending, setPending] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ date?: string; reason?: string }>({});
  const [showPast, setShowPast] = useState(false);

  const today = todayIn(timezone);
  const upcoming = closures.filter((c) => c.date >= today);
  const past = closures.filter((c) => c.date < today).reverse();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const reason = String(data.get('reason') ?? '').trim();
    const parsed = closureDaySchema.safeParse({
      date: data.get('date'),
      reason: reason === '' ? null : reason,
    });
    if (!parsed.success) {
      const next: { date?: string; reason?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as 'date' | 'reason';
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    if (parsed.data.date < today) {
      setErrors({ date: 'Choisissez une date à venir.' });
      return;
    }

    setErrors({});
    setError(null);
    setPending(true);
    try {
      const created = await api<ClosureDayDto>('/settings/closures', {
        method: 'POST',
        body: parsed.data,
      });
      onChange([...closures, created].sort((a, b) => a.date.localeCompare(b.date)));
      form.reset();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CLOSURE_EXISTS') {
        setErrors({ date: err.message });
      } else {
        setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
      }
    } finally {
      setPending(false);
    }
  }

  async function remove(closure: ClosureDayDto) {
    setRemovingId(closure.id);
    setError(null);
    try {
      await api<void>(`/settings/closures/${closure.id}`, { method: 'DELETE' });
      onChange(closures.filter((c) => c.id !== closure.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Suppression impossible.');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section
      id="fermetures"
      aria-labelledby="fermetures-titre"
      className="grid scroll-mt-28 gap-6 border-t border-line py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12"
    >
      <div>
        <h2 id="fermetures-titre" className="font-display text-[1.65rem] leading-tight text-ink">
          Fermetures exceptionnelles
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Jours fériés, congés, inventaire… Les fermetures à venir sont affichées sur le site
          public.
        </p>
      </div>

      <div className="max-w-xl">
        {error ? (
          <div className="mb-5">
            <FormMessage>{error}</FormMessage>
          </div>
        ) : null}

        {upcoming.length > 0 ? (
          <ul className="mb-8 divide-y divide-line border-y border-line">
            {upcoming.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 py-3.5">
                <span>
                  <span className="block text-[15px] text-ink first-letter:uppercase">
                    {formatCalendarDate(c.date)}
                  </span>
                  {c.reason ? (
                    <span className="mt-0.5 block text-[13px] text-muted">{c.reason}</span>
                  ) : null}
                </span>
                <Button
                  variant="danger-quiet"
                  pending={removingId === c.id}
                  onClick={() => void remove(c)}
                  aria-label={`Retirer la fermeture du ${formatCalendarDate(c.date)}`}
                >
                  Retirer
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-8 text-sm text-muted">Aucune fermeture exceptionnelle à venir.</p>
        )}

        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <h3 className="text-sm font-semibold text-ink">Ajouter une fermeture</h3>
          <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <Field label="Date" name="date" type="date" min={today} required error={errors.date} />
            <Field
              label="Motif (facultatif)"
              name="reason"
              maxLength={200}
              placeholder="Ex. Fête de l’Indépendance"
              hint="Visible par les clientes."
              error={errors.reason}
            />
          </div>
          <Button type="submit" pending={pending}>
            {pending ? 'Ajout…' : 'Ajouter'}
          </Button>
        </form>

        {past.length > 0 ? (
          <div className="mt-8">
            <Button
              variant="quiet"
              className="-ml-3"
              onClick={() => setShowPast((v) => !v)}
              aria-expanded={showPast}
            >
              {showPast ? 'Masquer' : 'Afficher'} les fermetures passées ({past.length})
            </Button>
            {showPast ? (
              <ul className="mt-2 space-y-1 text-[13px] text-muted">
                {past.map((c) => (
                  <li key={c.id} className="first-letter:uppercase">
                    {formatCalendarDate(c.date)}
                    {c.reason ? ` · ${c.reason}` : ''}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
