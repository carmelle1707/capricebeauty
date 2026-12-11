import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Écrans d'accès à l'espace de gestion : sobres, centrés sur la tâche,
 * avec la signature typographique du salon.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden flex-col justify-between bg-ink px-12 py-12 text-cream lg:flex">
        <Link href="/" className="font-display text-2xl tracking-[0.18em] uppercase">
          Caprice Beauty
        </Link>
        <div className="max-w-sm">
          <p className="font-display text-[2.6rem] leading-[1.1]">L’espace de gestion du salon.</p>
          <p className="mt-5 text-sm leading-relaxed text-cream/70">
            Rendez-vous, clientes, caisse et suivi de l’activité, réservés à l’équipe Caprice
            Beauty.
          </p>
        </div>
        <p className="text-xs text-cream/50">Accès réservé au personnel autorisé.</p>
      </aside>

      <main className="flex flex-col px-6 py-10 sm:px-10 lg:justify-center lg:px-20">
        <Link
          href="/"
          className="mb-14 font-display text-xl tracking-[0.18em] text-ink uppercase lg:hidden"
        >
          Caprice Beauty
        </Link>
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  );
}
