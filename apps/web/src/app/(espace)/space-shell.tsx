'use client';

import { ROLE_LABELS } from '@caprice/types';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ComponentType, type ReactNode, type SVGProps, useEffect, useState } from 'react';
import {
  BagIcon,
  BoxIcon,
  CalendarIcon,
  CashIcon,
  ClientIcon,
  CloseIcon,
  GearIcon,
  HomeIcon,
  InboxIcon,
  KeyIcon,
  LogoutIcon,
  MenuIcon,
  SparkleIcon,
  TeamIcon,
  UserIcon,
} from '@/components/brand/icons';
import { Logotype } from '@/components/brand/logotype';
import { Button, FormMessage } from '@/components/ui/form';
import {
  ACCOUNT_PATH,
  HOME_LABEL,
  ROLE_HOME,
  SPACE_SECTIONS,
  type SectionIcon,
} from '@/lib/navigation';
import { useSession } from '@/lib/session';

const ICONS: Record<SectionIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  home: HomeIcon,
  inbox: InboxIcon,
  calendar: CalendarIcon,
  clients: ClientIcon,
  cash: CashIcon,
  bag: BagIcon,
  sparkle: SparkleIcon,
  box: BoxIcon,
  team: TeamIcon,
  gear: GearIcon,
  key: KeyIcon,
};

interface NavItem {
  href: string;
  label: string;
  icon: SectionIcon;
}

/** Menu latéral brun de la planche 04 (réception et tableau de bord de la patronne). */
function SideNav({
  items,
  pathname,
  home,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  home: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Rubriques" className="mt-8 flex-1 overflow-y-auto px-3">
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const current = item.href === home ? pathname === home : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={current ? 'page' : undefined}
                className="flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-[14.5px] text-cream/80 transition-colors hover:bg-cream/10 hover:text-cream aria-[current=page]:bg-gold-deep aria-[current=page]:font-semibold aria-[current=page]:text-white"
              >
                <Icon className="shrink-0 text-[1.15rem]" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Cadre commun des espaces de gestion. Redirige vers le changement de mot de passe
 * s'il est obligatoire, et vers l'espace du rôle si la page ne lui correspond pas.
 * (Confort d'affichage : l'API refuse de toute façon les accès non autorisés.)
 */
export function SpaceShell({ children }: { children: ReactNode }) {
  const { state, logout, reload } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const user = state.status === 'authenticated' ? state.user : null;
  const home = user ? ROLE_HOME[user.role] : null;
  const onAccount = pathname === ACCOUNT_PATH || pathname.startsWith(`${ACCOUNT_PATH}/`);
  const allowed =
    !!user && (onAccount ? true : !user.mustChangePassword && pathname.startsWith(home!));

  useEffect(() => {
    if (!user || allowed) return;
    router.replace(user.mustChangePassword ? ACCOUNT_PATH : home!);
  }, [user, allowed, home, router]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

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

  const items: NavItem[] = user.mustChangePassword
    ? []
    : [{ href: home!, label: HOME_LABEL[user.role], icon: 'home' }, ...SPACE_SECTIONS[user.role]];
  const initial = user.displayName.trim().charAt(0).toUpperCase();

  const brand = (
    <Link
      href={user.mustChangePassword ? ACCOUNT_PATH : home!}
      className="block px-6 pt-7 text-center"
      aria-label="Caprice Beauty, accueil de l’espace"
    >
      <Logotype tone="light" className="text-[1.45rem]" />
      <span className="mt-3 block text-[11px] font-semibold tracking-[0.18em] text-gold-line uppercase">
        {ROLE_LABELS[user.role]}
      </span>
    </Link>
  );

  const accountLinks = (onNavigate?: () => void) => (
    <div className="space-y-1 border-t border-cream/10 px-3 py-4">
      <Link
        href={ACCOUNT_PATH}
        onClick={onNavigate}
        aria-current={onAccount ? 'page' : undefined}
        className="flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-[14px] text-cream/75 hover:bg-cream/10 hover:text-cream aria-[current=page]:bg-gold-deep aria-[current=page]:text-white"
      >
        <UserIcon className="text-[1.15rem]" />
        Mon compte
      </Link>
      <button
        type="button"
        onClick={() => void logout()}
        className="flex w-full items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-[14px] text-cream/75 hover:bg-cream/10 hover:text-cream"
      >
        <LogoutIcon className="text-[1.15rem]" />
        Se déconnecter
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-espresso lg:flex">
        {brand}
        <SideNav items={items} pathname={pathname} home={home!} />
        {accountLinks()}
      </aside>

      {menuOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            type="button"
            aria-label="Fermer le menu"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative flex h-full w-[min(84vw,300px)] flex-col bg-espresso">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Fermer le menu"
              className="absolute top-4 right-3 inline-flex size-10 items-center justify-center text-[1.3rem] text-cream/80"
            >
              <CloseIcon />
            </button>
            {brand}
            <SideNav
              items={items}
              pathname={pathname}
              home={home!}
              onNavigate={() => setMenuOpen(false)}
            />
            {accountLinks(() => setMenuOpen(false))}
          </div>
        </div>
      ) : null}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-cream/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-8 lg:px-10">
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Ouvrir le menu"
                aria-expanded={menuOpen}
                className="inline-flex size-10 items-center justify-center text-[1.35rem] text-ink"
              >
                <MenuIcon />
              </button>
              <Logotype className="text-[1.1rem]" />
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center rounded-full bg-sand font-display text-[1.05rem] font-semibold text-bark"
              >
                {initial}
              </span>
              <span className="hidden text-right leading-tight sm:block">
                <span className="block text-[14px] font-medium text-ink">{user.displayName}</span>
                <span className="block text-[12px] text-muted">{ROLE_LABELS[user.role]}</span>
              </span>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
