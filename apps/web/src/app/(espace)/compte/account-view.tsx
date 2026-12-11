'use client';

import type { SessionSummary } from '@caprice/types';
import { useRouter } from 'next/navigation';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { checkNewPassword, NewPasswordFields } from '@/components/password-fields';
import { Button, Field, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { ROLE_HOME } from '@/lib/navigation';
import { useSession } from '@/lib/session';

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Abidjan',
});

function describeDevice(userAgent: string | null): string {
  if (!userAgent) return 'Appareil inconnu';
  const os = /Android/i.test(userAgent)
    ? 'Android'
    : /iPhone|iPad/i.test(userAgent)
      ? 'iPhone / iPad'
      : /Windows/i.test(userAgent)
        ? 'Windows'
        : /Mac OS/i.test(userAgent)
          ? 'Mac'
          : /Linux/i.test(userAgent)
            ? 'Linux'
            : 'Autre système';
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Chrome\//.test(userAgent)
      ? 'Chrome'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Navigateur';
  return `${browser} · ${os}`;
}

export function AccountView() {
  const { state, reload } = useSession();
  if (state.status !== 'authenticated') return null;
  const { user } = state;

  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
      <section aria-labelledby="mot-de-passe" className="max-w-md">
        <h1 id="mot-de-passe" className="font-display text-[2.1rem] leading-tight text-ink">
          {user.mustChangePassword ? 'Choisissez votre mot de passe' : 'Mot de passe'}
        </h1>
        <p className="mt-2 text-sm text-muted">{user.email}</p>
        {user.mustChangePassword ? (
          <div className="mt-6">
            <FormMessage tone="info">
              Pour des raisons de sécurité, remplacez le mot de passe temporaire avant d’accéder à
              votre espace.
            </FormMessage>
          </div>
        ) : null}
        <ChangePasswordForm
          forced={user.mustChangePassword}
          onChanged={reload}
          homePath={ROLE_HOME[user.role]}
        />
      </section>

      {user.mustChangePassword ? null : <SessionsSection />}
    </div>
  );
}

function ChangePasswordForm({
  forced,
  onChanged,
  homePath,
}: {
  forced: boolean;
  onChanged: () => Promise<void>;
  homePath: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmation?: string;
  }>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get('currentPassword') ?? '');
    const newPassword = String(data.get('newPassword') ?? '');
    const check = {
      ...(currentPassword ? {} : { currentPassword: 'Saisissez votre mot de passe actuel.' }),
      ...checkNewPassword(newPassword, String(data.get('confirmation') ?? '')),
    };
    setErrors(check);
    setSuccess(false);
    if (Object.keys(check).length > 0) return;

    setError(null);
    setPending(true);
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      form.reset();
      await onChanged();
      if (forced) {
        router.replace(homePath);
      } else {
        setSuccess(true);
      }
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) {
        setErrors({
          currentPassword: err.fieldError('currentPassword'),
          newPassword: err.fieldError('newPassword'),
        });
      } else {
        setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      {success ? (
        <FormMessage tone="success">
          Mot de passe modifié. Vos autres appareils ont été déconnectés.
        </FormMessage>
      ) : null}
      <Field
        label={forced ? 'Mot de passe temporaire' : 'Mot de passe actuel'}
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={errors.currentPassword}
      />
      <NewPasswordFields errors={errors} />
      <Button type="submit" pending={pending}>
        {pending ? 'Enregistrement…' : 'Changer le mot de passe'}
      </Button>
    </form>
  );
}

function SessionsSection() {
  const { logout } = useSession();
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setSessions(await api<SessionSummary[]>('/auth/sessions'));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Impossible de charger les appareils.');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function revoke(id: string) {
    setBusyId(id);
    try {
      await api(`/auth/sessions/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Action impossible.');
    } finally {
      setBusyId(null);
    }
  }

  async function logoutEverywhere() {
    setBusyId('all');
    try {
      await api('/auth/logout-all', { method: 'POST' });
    } finally {
      await logout();
    }
  }

  return (
    <section aria-labelledby="appareils" className="max-w-xl">
      <h2 id="appareils" className="font-display text-[2.1rem] leading-tight text-ink">
        Appareils connectés
      </h2>
      <p className="mt-2 text-sm text-muted">
        Déconnectez un appareil perdu ou que vous n’utilisez plus.
      </p>

      <div className="mt-8">
        {error ? <FormMessage>{error}</FormMessage> : null}
        {sessions === null && !error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement…
          </p>
        ) : null}
        {sessions ? (
          <ul className="divide-y divide-line border-y border-line">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="text-[15px] text-ink">
                    {describeDevice(s.userAgent)}
                    {s.current ? (
                      <span className="ml-2 text-xs font-semibold tracking-wide text-success uppercase">
                        Cet appareil
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    Connecté le {dateFormat.format(new Date(s.createdAt))}
                  </p>
                </div>
                {s.current ? null : (
                  <Button
                    variant="quiet"
                    pending={busyId === s.id}
                    onClick={() => void revoke(s.id)}
                    aria-label={`Déconnecter ${describeDevice(s.userAgent)}`}
                  >
                    Déconnecter
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        {sessions && sessions.length > 1 ? (
          <Button
            variant="quiet"
            className="mt-4 -ml-3"
            pending={busyId === 'all'}
            onClick={() => void logoutEverywhere()}
          >
            Se déconnecter de tous les appareils
          </Button>
        ) : null}
      </div>
    </section>
  );
}
