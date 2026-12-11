'use client';

import type { SessionUser } from '@caprice/types';
import { loginSchema } from '@caprice/validation';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Button, Field, FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { landingPath, safeNextPath } from '@/lib/navigation';

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: data.get('email'),
      password: data.get('password'),
    });
    if (!parsed.success) {
      const errors: typeof fieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'email') errors.email = 'Saisissez une adresse e-mail valide.';
        if (key === 'password') errors.password = 'Saisissez votre mot de passe.';
      }
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setError(null);
    setPending(true);
    try {
      const user = await api<SessionUser>('/auth/login', {
        method: 'POST',
        body: parsed.data,
        noRefresh: true,
      });
      router.replace(
        landingPath(user.role, user.mustChangePassword, safeNextPath(params.get('suivant'))),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-9 space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
        error={fieldErrors.email}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.password}
      />
      <Button type="submit" pending={pending} className="w-full">
        {pending ? 'Connexion…' : 'Se connecter'}
      </Button>
      <p className="text-[13px] leading-relaxed text-muted">
        Mot de passe oublié ? Demandez un lien de réinitialisation à la direction du salon.
      </p>
    </form>
  );
}
