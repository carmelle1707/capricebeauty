import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-[2.1rem] leading-tight font-medium text-ink">Connexion</h1>
      <p className="mt-1.5 text-[14px] text-cocoa">Accédez à votre espace de gestion.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
