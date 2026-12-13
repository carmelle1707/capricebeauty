import type { ReactNode } from 'react';

/** Surtitre en petites capitales espacées (maquettes : « NOS PRESTATIONS », « À PROPOS »). */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`text-[11px] font-semibold tracking-[0.32em] text-gold-deep uppercase ${className}`}
    >
      {children}
    </p>
  );
}

/** Titre de section centré entre deux filets dorés (maquette : « Nos expertises »). */
export function RuledTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2
      id={id}
      className="flex items-center justify-center gap-5 text-center font-display text-[1.9rem] leading-tight font-medium text-ink sm:gap-8 lg:text-[2.6rem]"
    >
      <span aria-hidden="true" className="h-px w-10 shrink-0 bg-gold-line/70 sm:w-20 lg:w-28" />
      {children}
      <span aria-hidden="true" className="h-px w-10 shrink-0 bg-gold-line/70 sm:w-20 lg:w-28" />
    </h2>
  );
}

/** Conteneur horizontal commun aux sections du site public. */
export function Container({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-14 ${className}`}>{children}</div>
  );
}
