'use client';

import Link from 'next/link';
import { type FormEvent, useState, useSyncExternalStore } from 'react';
import { checkNewPassword, NewPasswordFields } from '@/components/password-fields';
import { Button, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';

/**
 * Le jeton est transmis dans le fragment (`#jeton=…`) : il n'est jamais envoyé au serveur
 * web ni conservé dans ses journaux, ni transmis à un autre site via l'en-tête Referer.
 */
function readToken(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get('jeton');
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

export function ActivateForm() {
  const token = useSyncExternalStore(subscribe, readToken, () => undefined);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ newPassword?: string; confirmation?: string }>({});

  if (token === undefined) return null; // rendu serveur : le fragment n'est lisible que dans le navigateur

  if (!token) {
    return (
      <div className="mt-9">
        <FormMessage>
          Ce lien est incomplet. Utilisez le lien exact transmis par la direction du salon.
        </FormMessage>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mt-9 space-y-6">
        <FormMessage tone="success">
          Votre mot de passe est enregistré. Vous pouvez maintenant vous connecter.
        </FormMessage>
        <Link
          href="/connexion"
          className="inline-flex h-11 items-center rounded-[3px] bg-ink px-5 text-sm font-semibold text-cream hover:bg-cocoa"
        >
          Aller à la connexion
        </Link>
      </div>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get('newPassword') ?? '');
    const check = checkNewPassword(newPassword, String(data.get('confirmation') ?? ''));
    setErrors(check);
    if (Object.keys(check).length > 0) return;

    setError(null);
    setPending(true);
    try {
      await api('/auth/password-reset/confirm', {
        method: 'POST',
        body: { token, newPassword },
        noRefresh: true,
      });
      history.replaceState(null, '', window.location.pathname); // retire le jeton de l'adresse
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.fieldError('newPassword')) {
        setErrors({ newPassword: err.fieldError('newPassword') });
      } else {
        setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-9 space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <NewPasswordFields errors={errors} />
      <Button type="submit" pending={pending} className="w-full">
        {pending ? 'Enregistrement…' : 'Enregistrer mon mot de passe'}
      </Button>
    </form>
  );
}
