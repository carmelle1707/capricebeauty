'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { CloseIcon, MenuIcon } from '@/components/brand/icons';
import { Logotype } from '@/components/brand/logotype';
import { isActivePath, SITE_NAV } from '@/lib/site';
import { BookingButton } from './booking-button';

/**
 * Menu mobile : panneau plein écran sur un `<dialog>` natif (piège du focus, touche
 * Échap et retour du focus au bouton gérés par le navigateur).
 */
export function MobileMenu({
  booking,
  location,
}: {
  booking: { href: string; external: boolean };
  location: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const close = () => dialog.current?.close();

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className="-mr-2 flex size-11 items-center justify-center text-[26px] text-ink"
      >
        <MenuIcon />
        <span className="sr-only">Ouvrir le menu</span>
      </button>

      <dialog
        ref={dialog}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-cream p-0 text-ink backdrop:bg-ink/40 open:flex open:flex-col"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5 sm:h-20 sm:px-8">
          <Link href="/" onClick={close} aria-label="Caprice Beauty, accueil">
            <Logotype className="text-[21px] sm:text-[27px]" />
          </Link>
          <button
            type="button"
            onClick={close}
            className="-mr-2 flex size-11 items-center justify-center text-[24px]"
          >
            <CloseIcon />
            <span className="sr-only">Fermer le menu</span>
          </button>
        </div>

        <nav
          aria-label="Navigation principale"
          className="flex-1 overflow-y-auto px-5 pt-6 sm:px-8"
        >
          <ul>
            {SITE_NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href} className="border-b border-line/70">
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active ? 'page' : undefined}
                    className="flex items-center justify-between py-4 font-display text-[32px] leading-tight text-cocoa aria-[current=page]:text-ink"
                  >
                    {item.label}
                    {active ? (
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
          <BookingButton {...booking} variant="solid" size="lg" className="w-full" />
          {location ? <p className="mt-4 text-center text-sm text-muted">{location}</p> : null}
        </div>
      </dialog>
    </div>
  );
}
