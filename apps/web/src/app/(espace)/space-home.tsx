'use client';

import { ROLE_LABELS, type Role } from '@caprice/types';
import Link from 'next/link';
import { ACCOUNT_PATH, SPACE_SECTIONS } from '@/lib/navigation';
import { useSession } from '@/lib/session';

const UPCOMING: Readonly<Record<Role, string>> = {
  OWNER:
    'Le suivi du chiffre d’affaires, des rendez-vous, de la caisse et du personnel sera ajouté dans les prochaines étapes du projet.',
  RECEPTIONIST:
    'Le planning, les fiches clientes, les rendez-vous et l’encaissement seront ajoutés dans les prochaines étapes du projet.',
  SUPER_ADMIN:
    'La consultation du journal technique sera ajoutée dans une prochaine étape du projet.',
};

/** Accueil d'un espace : volontairement honnête sur ce qui est disponible aujourd'hui. */
export function SpaceHome({ role }: { role: Role }) {
  const { state } = useSession();
  if (state.status !== 'authenticated') return null;
  const firstName = state.user.displayName.split(' ')[0];
  const items = [
    ...SPACE_SECTIONS[role],
    { href: ACCOUNT_PATH, label: 'Mon compte', description: 'Mot de passe et appareils connectés' },
  ];

  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold tracking-[0.14em] text-gold-deep uppercase">
        {ROLE_LABELS[role]}
      </p>
      <h1 className="mt-3 font-display text-[2.4rem] leading-tight text-ink sm:text-5xl">
        Bonjour {firstName}.
      </h1>
      <p className="mt-5 text-[15px] leading-relaxed text-cocoa">{UPCOMING[role]}</p>

      <section aria-labelledby="disponible" className="mt-12 border-t border-line pt-8">
        <h2 id="disponible" className="text-sm font-semibold text-ink">
          Disponible dès maintenant
        </h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex items-center justify-between gap-4 py-4 text-[15px] text-ink"
              >
                <span>
                  {item.label}
                  <span className="mt-0.5 block text-[13px] text-muted">{item.description}</span>
                </span>
                <span
                  aria-hidden
                  className="text-gold transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
