'use client';

import type { SalonSettingsDto } from '@caprice/types';
import { updateSalonSettingsSchema } from '@caprice/validation';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';

/** Façon de lire un champ du formulaire pour construire la modification envoyée à l'API. */
export type FieldKind = 'text' | 'optional-text' | 'optional-int' | 'int' | 'checkbox' | 'social';

export const SOCIAL_NETWORKS = [
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['facebook', 'Facebook'],
  ['youtube', 'YouTube'],
  ['snapchat', 'Snapchat'],
] as const;

function readField(data: FormData, name: string, kind: FieldKind): unknown {
  if (kind === 'checkbox') return data.get(name) === 'on';
  if (kind === 'social') {
    const links: Record<string, string> = {};
    for (const [key] of SOCIAL_NETWORKS) {
      const value = String(data.get(`social.${key}`) ?? '').trim();
      if (value) links[key] = value;
    }
    return links;
  }
  const raw = String(data.get(name) ?? '').trim();
  switch (kind) {
    case 'text':
      return raw;
    case 'optional-text':
      return raw === '' ? null : raw;
    case 'int':
      return raw === '' ? Number.NaN : Number(raw);
    case 'optional-int':
      return raw === '' ? null : Number(raw);
  }
}

/**
 * Une section de paramètres = un formulaire indépendant : seule cette partie est envoyée,
 * validée avec le schéma partagé, et tracée comme une modification distincte dans le journal.
 */
export function SettingsSection({
  id,
  title,
  description,
  fields,
  onSaved,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  fields: Record<string, FieldKind>;
  onSaved: (settings: SalonSettingsDto) => void;
  children: (errors: Record<string, string | undefined>) => ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const payload = Object.fromEntries(
      Object.entries(fields).map(([name, kind]) => [name, readField(data, name, kind)]),
    );
    setSaved(false);
    const parsed = updateSalonSettingsSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setError(null);
    setPending(true);
    try {
      onSaved(await api<SalonSettingsDto>('/settings', { method: 'PATCH', body: parsed.data }));
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.path, d.message])));
      } else {
        setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      id={id}
      aria-labelledby={`${id}-titre`}
      className="grid scroll-mt-28 gap-6 border-t border-line py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12"
    >
      <div>
        <h2 id={`${id}-titre`} className="font-display text-[1.65rem] leading-tight text-ink">
          {title}
        </h2>
        <div className="mt-2 text-sm leading-relaxed text-muted">{description}</div>
      </div>
      <form
        onSubmit={onSubmit}
        noValidate
        onChange={() => setSaved(false)}
        className="max-w-xl space-y-5"
      >
        {error ? <FormMessage>{error}</FormMessage> : null}
        {errors.form ? <FormMessage>{errors.form}</FormMessage> : null}
        {children(errors)}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <Button type="submit" pending={pending}>
            {pending ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
          <p role="status" className="text-sm text-success">
            {saved ? 'Modifications enregistrées.' : ''}
          </p>
        </div>
      </form>
    </section>
  );
}
