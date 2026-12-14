import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logotype } from '@/components/brand/logotype';
import { MEDIAS } from '@/content/medias';

/** Signature de l'espace de gestion : logotype, « Management » et la phrase de la planche 04. */
function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="text-center">
      <Link href="/" aria-label="Caprice Beauty, retour au site" className="inline-block">
        <Logotype className={compact ? 'text-[1.7rem]' : 'text-[2.7rem] xl:text-[3.1rem]'} />
      </Link>
      <p
        className={`font-display text-bark italic ${compact ? 'mt-2.5 text-[1.25rem]' : 'mt-5 text-[1.9rem]'}`}
      >
        Management
      </p>
    </div>
  );
}

/**
 * Écrans d'accès aux espaces de gestion (planche 04, « Connexion ») : le salon en fond clair
 * à gauche, la carte de connexion à droite. Sur mobile, la signature passe au-dessus de la carte.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden lg:block">
        <Image
          src={MEDIAS.salonCoin.src}
          alt=""
          fill
          sizes="55vw"
          className="object-cover"
          priority
        />
        {/* Voile crème : la photo, en basse définition, reste une ambiance et le texte reste lisible. */}
        <div className="absolute inset-0 bg-gradient-to-r from-cream/95 via-cream/80 to-cream/55" />
        <div className="relative flex h-full flex-col items-center justify-center px-12 xl:px-20">
          <Brand />
          <span aria-hidden="true" className="mt-12 h-px w-16 bg-gold-line" />
          <p className="mt-10 max-w-[16ch] text-center font-display text-[2.3rem] leading-[1.15] text-ink xl:text-[2.6rem]">
            Gérez votre salon en toute simplicité.
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-10">
        <div className="mb-9 lg:hidden">
          <Brand compact />
        </div>
        <div className="w-full max-w-[420px] rounded-[18px] border border-line/70 bg-white/85 px-6 py-8 shadow-[0_28px_60px_-34px_rgba(58,36,24,0.4)] sm:px-9 sm:py-10">
          {children}
        </div>
        <div className="mt-7 flex flex-col items-center gap-2 text-center text-[13px] text-muted">
          <p>Accès réservé à l’équipe du salon.</p>
          <Link
            href="/"
            className="font-medium text-cocoa underline-offset-4 hover:text-ink hover:underline"
          >
            Retour au site
          </Link>
        </div>
      </main>
    </div>
  );
}
