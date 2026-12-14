import type { Metadata } from 'next';
import Image from 'next/image';
import type { ComponentType, SVGProps } from 'react';
import {
  ArmchairIcon,
  ArrowUpRightIcon,
  PinIcon,
  ShieldCheckIcon,
  TeamIcon,
} from '@/components/brand/icons';
import { MEDIAS, type Media } from '@/content/medias';
import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink, fullLocation } from '@/lib/site';
import { BookingButton, pillClasses } from '../_components/booking-button';
import { Container } from '../_home/section-title';

export const metadata: Metadata = {
  title: 'Le salon',
  description:
    'Caprice Beauty, un espace dédié à votre beauté, à votre bien-être et à la mise en valeur de vos cheveux.',
};

/**
 * Les espaces du salon. Les photos viennent des vidéos (format portrait, basse définition) :
 * trois vues côte à côte à leur taille réelle plutôt qu'une seule photo panoramique agrandie
 * comme sur la planche, qui serait floue.
 */
const SPACES: { media: Media; label: string }[] = [
  { media: MEDIAS.salonOnglerie, label: 'Espace onglerie' },
  { media: MEDIAS.salonPedicure, label: 'Espace pédicure' },
  { media: MEDIAS.salonCoin, label: 'Coin détente' },
];

/** « Notre univers » : les trois valeurs de la planche 04. */
const VALUES: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string }[] = [
  { icon: ArmchairIcon, label: 'Confort' },
  { icon: ShieldCheckIcon, label: 'Hygiène' },
  // Trait d'union conditionnel : coupure « Profession-nalisme » seulement si la carte est étroite.
  { icon: TeamIcon, label: 'Profession­nalisme' },
];

/** Le salon (planche 04) : présentation, les espaces, notre univers, notre équipe, venir. */
export default async function LeSalonPage() {
  const settings = await getPublicSettings();
  const location = fullLocation(settings);
  const booking = bookingLink(settings);

  return (
    <Container className="pt-12 pb-20 lg:pt-16 lg:pb-28">
      <header className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-medium text-ink lg:text-[3.4rem]">
          Le salon
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-cocoa lg:text-base">
          Caprice Beauty, un espace dédié à votre beauté, à votre bien-être et à la mise en valeur
          de vos cheveux.
        </p>
      </header>

      <ul
        aria-label="Les espaces du salon"
        className="mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-3 sm:gap-4 lg:mt-14 lg:grid-cols-3"
      >
        {SPACES.map(({ media, label }, i) => (
          <li key={label} className={i === 0 ? 'col-span-2 lg:col-span-1' : ''}>
            <figure>
              <div
                className={`relative overflow-hidden rounded-[14px] bg-sand ${
                  i === 0 ? 'aspect-[4/3] lg:aspect-[3/4]' : 'aspect-[3/4]'
                }`}
              >
                <Image
                  src={media.src}
                  alt={media.alt}
                  fill
                  sizes={
                    i === 0 ? '(min-width: 1024px) 330px, 100vw' : '(min-width: 1024px) 330px, 50vw'
                  }
                  className="object-cover"
                  priority={i === 0}
                />
              </div>
              <figcaption className="mt-2.5 text-[13px] font-medium text-cocoa">{label}</figcaption>
            </figure>
          </li>
        ))}
      </ul>

      <section
        aria-labelledby="univers-titre"
        className="mx-auto mt-16 grid max-w-5xl gap-8 lg:mt-24 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14"
      >
        <div>
          <h2
            id="univers-titre"
            className="font-display text-[2rem] leading-tight font-medium text-ink lg:text-[2.6rem]"
          >
            Notre univers
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-cocoa lg:text-base">
            Un salon moderne, chaleureux et raffiné, où chaque détail est pensé pour vous offrir une
            expérience agréable.
          </p>
        </div>
        <ul className="grid grid-cols-3 gap-3 sm:gap-4">
          {VALUES.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex flex-col items-center gap-3 rounded-[14px] border border-line/80 bg-white/55 px-2 py-6 text-center sm:py-8"
            >
              <Icon className="text-[28px] text-gold-deep" />
              <span className="w-full text-[12.5px] leading-snug font-medium text-ink sm:text-[14px]">
                {label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="equipe-titre"
        className="mx-auto mt-16 grid max-w-5xl overflow-hidden rounded-[18px] bg-sand sm:grid-cols-[0.9fr_1.1fr] lg:mt-24"
      >
        <div className="relative aspect-[33/39] sm:aspect-auto sm:min-h-[340px]">
          <Image
            src={MEDIAS.equipeTabliers.src}
            alt={MEDIAS.equipeTabliers.alt}
            fill
            sizes="(min-width: 640px) 440px, 100vw"
            className="object-cover object-[50%_30%]"
          />
        </div>
        <div className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
          <h2
            id="equipe-titre"
            className="font-display text-[2rem] leading-tight font-medium text-ink lg:text-[2.6rem]"
          >
            Notre équipe
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-cocoa lg:text-base">
            Une équipe passionnée et qualifiée, à votre écoute.
          </p>
        </div>
      </section>

      <aside className="mx-auto mt-14 flex max-w-5xl flex-col items-center gap-5 border-t border-line pt-10 text-center lg:mt-20">
        <p className="font-display text-[1.6rem] leading-snug text-ink lg:text-[2rem]">
          Venez nous rendre visite
        </p>
        {location ? (
          <p className="-mt-2 flex items-center gap-2 text-[15px] text-cocoa">
            <PinIcon className="shrink-0 text-gold-deep" />
            {location}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <BookingButton {...booking} variant="solid" />
          {settings?.googleMapsUrl ? (
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClasses('soft')}
            >
              Itinéraire
              <ArrowUpRightIcon className="text-base" />
            </a>
          ) : null}
        </div>
      </aside>
    </Container>
  );
}
