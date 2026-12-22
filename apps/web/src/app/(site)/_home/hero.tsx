import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRightIcon } from '@/components/brand/icons';
import { IMAGES } from '@/content/images';
import { BookingButton } from '../_components/booking-button';
import { HeroScene } from './hero-scene';

const SUBJECT = IMAGES.heroArtOfHair;

/**
 * Hero « The Art of Hair » (docs/08 § 31) : une affiche de campagne en trois plans.
 *
 *   1. le fond de studio champagne (dégradé CSS, aucune image à télécharger) ;
 *   2. le grand mot « The Art of Hair », plein, derrière le modèle ;
 *   3. le modèle détouré (scripts/hero-cutout.mjs) : ses tresses passent devant les lettres ;
 *   4. le même mot en filet d'or, devant : il reste lisible à travers les tresses.
 *
 * Le titre, l'accroche et les boutons restent au premier plan. Le relief vient de ces plans,
 * inclinés en perspective selon la souris, le doigt, le gyroscope ou un lent mouvement continu,`n * et séparés au défilement (`hero-scene.tsx`).
 * Tout le texte est rendu côté serveur ; l'ouverture est en CSS.
 */
export function Hero({ booking }: { booking: { href: string; external: boolean } }) {
  const bookingLabel = booking.external ? 'Réserver sur WhatsApp' : 'Prendre rendez-vous';
  return (
    <HeroScene>
      {/* La scène : en haut sur mobile (le texte vient dessous), plein cadre sur ordinateur. */}
      <div
        data-stage
        className="absolute inset-x-0 top-0 h-[125vw] overflow-hidden sm:h-[100vw] lg:inset-0 lg:h-auto"
      >
        {/* Plan 1 : fond de studio. Un éclairage doux derrière la tête, les bords plus sombres. */}
        <div
          aria-hidden="true"
          data-depth="0.25"
          className="absolute -inset-[4%] bg-[radial-gradient(ellipse_70%_75%_at_64%_38%,#f4ead9_0%,#e9d9bd_45%,#d6bf98_78%,#c2a57a_100%)] lg:bg-[radial-gradient(ellipse_55%_80%_at_66%_40%,#f4ead9_0%,#e9d9bd_42%,#d6bf98_76%,#bf9f72_100%)]"
        />

        {/* Plan 2 : le mot de campagne, plein, derrière le modèle. Décoratif : le titre est le h1. */}
        <CampaignWord depth="0.55" />

        {/* Plan 3 : le modèle. Ancré en bas ; ses tresses s'effacent vers la gauche. */}
        <div
          data-depth="1"
          className="pointer-events-none absolute bottom-0 left-1/2 aspect-[1600/1441] h-[96%] -translate-x-[36%] lg:right-[-16%] lg:left-auto lg:h-[94%] lg:translate-x-0 xl:right-[-6%] xl:h-[104%]"
        >
          <div data-scroll="subject" className="absolute inset-0">
            <Image
              src={SUBJECT.src}
              alt={SUBJECT.alt}
              fill
              priority
              sizes="(min-width: 1024px) 64vw, 140vw"
              className="animate-focus-in object-contain object-bottom"
            />
          </div>
        </div>

        {/* Plan 4 : le même mot, en filet d'or, devant le modèle. Là où les tresses couvrent les
            lettres pleines, le contour reste lisible : le mot se lit en entier et le modèle
            paraît pris entre deux plans. */}
        <CampaignWord depth="0.55" outline />
        {/* Le bas du modèle se fond dans le fond de studio : pas de coupe nette à la taille. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] bg-linear-to-b from-transparent to-[#d9c3a0] lg:h-[22%] lg:to-[#d3bb94]"
        />
      </div>

      {/* Premier plan : titre, accroche, actions, légende. */}
      <div className="relative z-[2] mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pt-[112vw] pb-10 sm:px-8 sm:pt-[90vw] lg:px-[4vw] lg:pt-0 lg:pb-[7vh]">
        <div className="max-w-[34rem] lg:max-w-[44%] xl:max-w-[46%]">
          <p className="animate-fade-up text-[11px] font-semibold tracking-[0.26em] text-gold-deep uppercase [animation-delay:0.5s]">
            Salon de beauté
          </p>
          <h1 className="mt-3 font-display text-[2.7rem] leading-[0.95] font-medium tracking-[-0.01em] text-ink sm:text-6xl lg:mt-4 lg:text-[clamp(3.4rem,4.6vw,5rem)]">
            <Line className="inline-block" delay="0.55s">
              Investissez dans vos
            </Line>{' '}
            <Line className="inline-block" delay="0.67s">
              <em className="pr-[0.08em] text-gold-deep">cheveux.</em>
            </Line>
          </h1>
          <p className="mt-4 max-w-[26rem] animate-fade-up text-[15px] leading-relaxed text-cocoa [animation-delay:0.8s] lg:mt-6 lg:text-lg">
            L’art de révéler votre beauté, jusque dans les moindres détails.
          </p>
          <div className="mt-7 flex animate-fade-up flex-col items-start gap-4 [animation-delay:0.95s] sm:flex-row sm:items-center sm:gap-7 lg:mt-9">
            <BookingButton
              {...booking}
              variant="solid"
              size="lg"
              label={bookingLabel}
              className="whitespace-nowrap"
            />
            <Link
              href="/prestations"
              className="group inline-flex items-center gap-2 border-b whitespace-nowrap border-ink/40 pb-1 text-[15px] font-medium text-ink transition-colors hover:border-gold-deep hover:text-gold-deep"
            >
              Découvrir nos prestations
              <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Légende façon magazine : dit ce qu'on voit, et que ce n'est pas une cliente. */}
        <p className="mt-10 animate-fade-up text-[10.5px] font-medium tracking-[0.2em] text-ink/75 uppercase [animation-delay:1.1s] lg:mt-8 xl:absolute xl:right-[4vw] xl:bottom-[7vh] xl:mt-0">
          Knotless, longueur taille
          <span className="mx-2 inline-block h-px w-6 translate-y-[-3px] bg-[#0e0a08]/60" />
          {SUBJECT.illustration ? 'Visuel d’illustration' : 'Caprice Beauty'}
        </p>
      </div>
    </HeroScene>
  );
}

/** Ligne révélée de bas en haut derrière un masque (titre et mot de campagne). */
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

function WordLine({
  children,
  className,
  delay,
}: {
  children: ReactNode;
  className: string;
  delay: string;
}) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <span className="block animate-rise" style={{ animationDelay: delay }}>
        {children}
      </span>
    </span>
  );
}

/**
 * « The Art of Hair », en deux exemplaires superposés au pixel près : plein derrière le modèle,
 * en contour devant. Les deux bougent ensemble (même profondeur).
 */
function CampaignWord({ depth, outline = false }: { depth: string; outline?: boolean }) {
  return (
    <p
      aria-hidden="true"
      data-depth={depth}
      className={`pointer-events-none absolute inset-x-0 top-[5%] font-display leading-[0.8] font-medium tracking-[0.02em] uppercase select-none lg:top-[9%] ${
        outline
          ? 'text-transparent [-webkit-text-stroke:1px_rgb(168_122_62/0.85)] lg:[-webkit-text-stroke:1.5px_rgb(168_122_62/0.85)]'
          : 'text-gold-line'
      }`}
    >
      <span data-scroll="word" className="block">
        <WordLine className="pl-[5vw] text-[19vw] lg:pl-[4vw] lg:text-[12.4vw]" delay="0.15s">
          The Art
        </WordLine>
        <WordLine className="pl-[18vw] text-[19vw] lg:pl-[13vw] lg:text-[12.4vw]" delay="0.3s">
          <em className="pr-[0.05em] font-display normal-case italic">of</em> Hair
        </WordLine>
      </span>
    </p>
  );
}
