import type { Metadata } from 'next';
import { ActivateForm } from './activate-form';

export const metadata: Metadata = { title: 'Choisir un mot de passe' };

export default function ActivatePage() {
  return (
    <>
      <h1 className="font-display text-[2.1rem] leading-tight text-ink">
        Choisir votre mot de passe
      </h1>
      <p className="mt-2 text-sm text-muted">
        Ce lien est personnel et ne fonctionne qu’une seule fois.
      </p>
      <ActivateForm />
    </>
  );
}
