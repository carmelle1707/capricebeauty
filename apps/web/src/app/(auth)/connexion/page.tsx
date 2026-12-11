import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-[2.1rem] leading-tight text-ink">Connexion</h1>
      <p className="mt-2 text-sm text-muted">Identifiez-vous pour accéder à votre espace.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
