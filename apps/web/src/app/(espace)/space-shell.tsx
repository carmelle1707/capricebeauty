'use client';

import { ROLE_LABELS } from '@caprice/types';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { ACCOUNT_PATH, ROLE_HOME, SPACE_SECTIONS } from '@/lib/navigation';
import { useSession } from '@/lib/session';

/**
 * Cadre commun des espaces de gestion. Redirige vers le changement de mot de passe
 * s'il est obligatoire, et vers l'espace du rôle si la page ne lui correspond pas.
 * (Confort d'affichage : l'API refuse de toute façon les accès non autorisés.)
 */
export function SpaceShell({ children }: { children: ReactNode }) {
  const { state, logout, reload } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const user = state.status === 'authenticated' ? state.user : null;
  const home = user ? ROLE_HOME[user.role] : null;
  const sections = user ? SPACE_SECTIONS[user.role] : [];
  const onAccount = pathname === ACCOUNT_PATH || pathname.startsWith(`${ACCOUNT_PATH}/`);
  const allowed =
    !!user && (onAccount ? true : !user.mustChangePassword && pathname.startsWith(home!));

  useEffect(() => {
    if (!user || allowed) return;
    router.replace(user.mustChangePassword ? ACCOUNT_PATH : home!);
  }, [user, allowed, home, router]);

  if (state.status === 'error') {
    return (
      <main className="mx-auto max-w-md px-6 py-24">
        <FormMessage>{state.message}</FormMessage>
        <Button className="mt-6" onClick={() => void reload()}>
          Réessayer
        </Button>
      </main>
    );
  }

  if (!user || !allowed) {
    return (
      <main className="flex min-h-screen items-center justify-center" aria-busy="true">
        <p className="text-sm text-muted">Chargement de votre espace…</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex items-baseline gap-4">
            <Link
              href={user.mustChangePassword ? ACCOUNT_PATH : home!}
              className="font-display text-[15px] tracking-[0.1em] whitespace-nowrap text-ink uppercase sm:text-lg sm:tracking-[0.16em]"
            >
              Caprice Beauty
            </Link>
            <span className="hidden text-xs font-semibold tracking-[0.12em] text-gold-deep uppercase sm:inline">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <nav aria-label="Compte" className="flex shrink-0 items-center sm:gap-3">
            <Link
              href={ACCOUNT_PATH}
              aria-current={onAccount ? 'page' : undefined}
              className="max-w-[12rem] truncate px-2 text-sm text-cocoa hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <span className="sm:hidden">Compte</span>
              <span className="hidden sm:inline">{user.displayName}</span>
            </Link>
            <Button variant="quiet" className="whitespace-nowrap" onClick={() => void logout()}>
              <span className="sm:hidden">Déconnexion</span>
              <span className="hidden sm:inline">Se déconnecter</span>
            </Button>
          </nav>
        </div>
        {sections.length > 0 && !user.mustChangePassword ? (
          <nav aria-label="Rubriques" className="mx-auto max-w-6xl overflow-x-auto px-5 sm:px-8">
            <ul className="-mb-px flex gap-6">
              {[{ href: home!, label: 'Accueil' }, ...sections].map((item) => {
                const current =
                  item.href === home ? pathname === home : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? 'page' : undefined}
                      className="block border-b-2 border-transparent py-3 text-sm whitespace-nowrap text-cocoa transition-colors hover:text-ink aria-[current=page]:border-gold aria-[current=page]:font-semibold aria-[current=page]:text-ink"
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">{children}</main>
    </div>
  );
}
