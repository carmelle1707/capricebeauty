'use client';

import type { SessionUser } from '@caprice/types';
import { loginSchema } from '@caprice/validation';
import { useRouter, useSearchParams } from 'next/navigation';
import { type ComponentProps, type FormEvent, type ReactNode, useId, useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from '@/components/brand/icons';
import { FormMessage } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { landingPath, safeNextPath } from '@/lib/navigation';

/** Champ de la planche 04 : pictogramme à gauche, action facultative à droite. */
function IconField({
  label,
  icon,
  error,
  trailing,
  ...input
}: Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  icon: ReactNode;
  error?: string;
  trailing?: ReactNode;
}) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium text-ink">
        {label}
      </label>
      <div className="relative mt-1.5">
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[1.15rem] text-bark">
          {icon}
        </span>
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={`block h-12 w-full rounded-[10px] border border-line bg-white pl-11 text-[15px] text-ink transition-colors hover:border-cocoa/40 focus:border-gold-deep focus:outline-none aria-invalid:border-danger ${trailing ? 'pr-12' : 'pr-3.5'}`}
          {...input}
        />
        {trailing ? (
          <span className="absolute top-1/2 right-1.5 -translate-y-1/2">{trailing}</span>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 text-[13px] leading-snug text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: data.get('email'),
      password: data.get('password'),
      rememberMe: data.get('rememberMe') === 'on',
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
    <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <IconField
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
        icon={<MailIcon />}
        error={fieldErrors.email}
      />
      <IconField
        label="Mot de passe"
        name="password"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        required
        icon={<LockIcon />}
        error={fieldErrors.password}
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            className="inline-flex size-9 items-center justify-center rounded-[8px] text-[1.15rem] text-bark hover:text-ink"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] text-cocoa">
          <input
            type="checkbox"
            name="rememberMe"
            className="size-4 accent-[var(--color-gold-deep)]"
          />
          Se souvenir de moi
        </label>
        <button
          type="button"
          onClick={() => setForgotOpen((v) => !v)}
          aria-expanded={forgotOpen}
          aria-controls="mot-de-passe-oublie"
          className="text-[14px] font-medium text-gold-deep underline underline-offset-4 hover:text-ink"
        >
          Mot de passe oublié ?
        </button>
      </div>
      {forgotOpen ? (
        <p
          id="mot-de-passe-oublie"
          className="rounded-[10px] bg-sand/70 px-3.5 py-3 text-[13.5px] leading-relaxed text-cocoa"
        >
          Demandez un lien de réinitialisation à la direction du salon : il se crée depuis l’écran
          Équipe. Pour le compte de la direction, adressez-vous à l’administrateur technique.
        </p>
      ) : null}
      <p className="-mt-2 text-[12.5px] leading-snug text-muted">
        Sur un ordinateur partagé, laissez « Se souvenir de moi » décoché : la session se ferme avec
        le navigateur.
      </p>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="h-12 w-full rounded-[10px] bg-espresso text-[15px] font-semibold text-cream transition-colors duration-300 hover:bg-ink disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  );
}
