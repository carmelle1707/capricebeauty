import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRightIcon } from '@/components/brand/icons';
import { BookingButton, pillClasses } from '../_components/booking-button';
import { HERO_SLIDES } from './hero-slides';
import { HeroStage } from './hero-stage';

/** Hero de l'accueil (planche 04). Le texte est rendu côté serveur. */
export function Hero({ booking }: { booking: { href: string; external: boolean } }) {
  const bookingLabel = booking.external ? 'Réserver sur WhatsApp' : 'Prendre rendez-vous';
  return (
    <HeroStage slides={HERO_SLIDES}>
      <p className="mb-4 hidden animate-fade-up text-[12px] font-semibold tracking-[0.22em] text-gold-deep uppercase lg:mb-6 lg:block">
        Salon de beauté
      </p>
      <h1 className="font-display text-[2.6rem] leading-[0.98] font-medium tracking-[-0.01em] text-ink sm:text-6xl lg:text-[clamp(4.5rem,6.3vw,6.4rem)] lg:leading-[0.92]">
        <Line className="block" delay="0.1s">
          Investissez
        </Line>{' '}
        <Line className="inline-block lg:block" delay="0.22s">
          dans vos
        </Line>{' '}
        <Line className="inline-block lg:block" delay="0.34s">
          <em className="pr-[0.08em] text-gold">cheveux.</em>
        </Line>
      </h1>

      <p className="mt-4 animate-fade-up text-[15px] leading-relaxed text-cocoa [animation-delay:0.55s] lg:mt-8 lg:text-xl lg:leading-relaxed">
        L’art de révéler votre beauté,
        <br />
        jusque dans les moindres détails.
      </p>

      <div className="mt-10 hidden animate-fade-up gap-3 [animation-delay:0.7s] lg:flex">
        <Link href="/prestations" className={`group ${pillClasses('solid', 'md')}`}>
          Découvrir nos prestations
          <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
        <BookingButton {...booking} variant="soft" size="md" label={bookingLabel} />
      </div>

      {/* Mobile : la réservation d'abord, la découverte juste dessous, à la même largeur. */}
      <div className="mt-6 flex animate-fade-up flex-col items-center gap-3 [animation-delay:0.7s] lg:hidden">
        <BookingButton
          {...booking}
          variant="solid"
          size="lg"
          label={bookingLabel}
          className="w-full max-w-[19rem]"
        />
        <Link
          href="/prestations"
          className={`group w-full max-w-[19rem] justify-center ${pillClasses('soft', 'lg')}`}
        >
          Découvrir nos prestations
          <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>
    </HeroStage>
  );
}

/** Ligne du titre révélée de bas en haut, derrière un masque. */
function Line({
  children,
  className,
  delay,
}: {
  children: ReactNode;
  className: string;
  delay: string;
}) {
  return (
    <span className={`${className} -mb-[0.12em] overflow-hidden pb-[0.12em] align-top`}>
      <span className="inline-block animate-rise" style={{ animationDelay: delay }}>
        {children}
      </span>
    </span>
  );
}
