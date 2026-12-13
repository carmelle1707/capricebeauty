'use client';

import type { PublicServiceCategoryDto, PublicServiceDto } from '@caprice/types';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ClockIcon, TagIcon } from '@/components/brand/icons';
import { MediaPlaceholder } from '@/components/media-placeholder';
import type { Media } from '@/content/medias';
import { formatDuration, formatServicePrice, summarizeCategory } from '@/lib/service-format';
import { BookingButton } from '../_components/booking-button';

type Booking = { href: string; external: boolean };

export interface FamilyView extends Omit<PublicServiceCategoryDto, 'services'> {
  shortName: string;
  image: Media | null;
  booking: Booking;
  services: (PublicServiceDto & { booking: Booking })[];
}

const ALL = 'toutes';

/**
 * Filtres et cartes de la page Prestations. Le filtre suit l'ancre de l'adresse
 * (`/prestations#onglerie`) : les cartes de l'accueil mènent directement à la bonne famille.
 */
export function ServicesExplorer({ families }: { families: FamilyView[] }) {
  const [active, setActive] = useState<string>(ALL);

  useEffect(() => {
    const fromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      setActive(families.some((f) => f.slug === slug) ? slug : ALL);
    };
    // L'ancre n'existe que dans le navigateur : lecture après le premier rendu.
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [families]);

  function select(slug: string) {
    setActive(slug);
    const url = slug === ALL ? window.location.pathname : `#${slug}`;
    window.history.replaceState(null, '', url);
  }

  const shown = active === ALL ? families : families.filter((f) => f.slug === active);
  const detailed = shown.filter((f) => f.services.length > 0);
  const single = active !== ALL && shown.length === 1 ? shown[0] : null;

  return (
    <>
      <div
        role="group"
        aria-label="Filtrer par famille"
        className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 lg:mt-10"
      >
        {[{ slug: ALL, shortName: 'Toutes' }, ...families].map((f) => {
          const pressed = active === f.slug;
          return (
            <button
              key={f.slug}
              type="button"
              aria-pressed={pressed}
              onClick={() => select(f.slug)}
              className={`h-10 shrink-0 rounded-full border px-5 text-[14px] font-medium transition-colors duration-200 ${
                pressed
                  ? 'border-espresso bg-espresso text-cream'
                  : 'border-line bg-white/60 text-ink hover:border-gold-line hover:bg-white'
              }`}
            >
              {f.shortName}
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {active === ALL
          ? `${families.length} familles affichées`
          : `Famille ${shown[0]?.name ?? ''}`}
      </p>

      {single ? (
        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
          <FamilyCard family={single} />
          <PriceList families={[single]} />
        </div>
      ) : (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:mt-12 lg:grid-cols-4">
            {shown.map((family) => (
              <li key={family.slug} className="flex">
                <FamilyCard family={family} />
              </li>
            ))}
          </ul>
          {detailed.length > 0 ? (
            <section aria-labelledby="tarifs-titre" className="mt-16 lg:mt-24">
              <h2
                id="tarifs-titre"
                className="text-center font-display text-[1.9rem] font-medium text-ink lg:text-[2.4rem]"
              >
                Le détail des tarifs
              </h2>
              <div className="mx-auto mt-8 max-w-4xl">
                <PriceList families={detailed} />
              </div>
            </section>
          ) : null}
        </>
      )}
    </>
  );
}

function FamilyCard({ family }: { family: FamilyView }) {
  const summary = summarizeCategory(family.services);
  return (
    <article className="flex w-full flex-col overflow-hidden rounded-[14px] border border-line/80 bg-white/55">
      <div className="relative aspect-[4/3] overflow-hidden">
        {family.image ? (
          <Image
            src={family.image.src}
            alt={family.image.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-[50%_35%]"
          />
        ) : (
          <MediaPlaceholder label={family.name} className="h-full w-full" />
        )}
      </div>
      <div className="flex flex-1 flex-col px-3.5 pt-4 pb-4 sm:px-5 sm:pt-5 sm:pb-6">
        <h2 className="font-display text-[1.2rem] leading-tight font-medium text-ink sm:text-[1.5rem]">
          {family.name}
        </h2>
        {family.description ? (
          <p className="mt-2 text-[13px] leading-relaxed text-cocoa sm:text-[14px]">
            {family.description}
          </p>
        ) : null}
        {summary.price || summary.duration ? (
          <dl className="mt-3 space-y-1.5 text-[13px] text-ink sm:mt-4 sm:space-y-2 sm:text-[14px]">
            {summary.price ? (
              <div className="flex items-center gap-2.5">
                <dt>
                  <TagIcon className="text-[17px] text-gold-deep" />
                  <span className="sr-only">Tarif</span>
                </dt>
                <dd>{summary.price}</dd>
              </div>
            ) : null}
            {summary.duration ? (
              <div className="flex items-center gap-2.5">
                <dt>
                  <ClockIcon className="text-[17px] text-gold-deep" />
                  <span className="sr-only">Durée</span>
                </dt>
                <dd>{summary.duration}</dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="mt-3 text-[13px] leading-relaxed text-muted sm:mt-4 sm:text-[14px]">
            Tarifs sur demande, selon votre projet.
          </p>
        )}
        <div className="mt-auto pt-4 sm:pt-6">
          <BookingButton
            {...family.booking}
            variant="solid"
            label="Réserver"
            className="!h-9 !gap-2 !px-4 !text-[13px] sm:!h-10 sm:!px-5 sm:!text-[14px]"
          />
        </div>
      </div>
    </article>
  );
}

function PriceList({ families }: { families: FamilyView[] }) {
  if (families.every((f) => f.services.length === 0)) {
    return (
      <div className="rounded-[14px] border border-line/80 bg-sand/50 px-6 py-8">
        <p className="font-display text-[1.4rem] text-ink">Tarifs sur demande</p>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-cocoa">
          Chaque coiffure est adaptée à vos envies et à vos cheveux. Écrivez-nous : nous vous
          répondons avec un tarif et une durée précis.
        </p>
        <div className="mt-5">
          <BookingButton {...families[0]!.booking} variant="solid" label="Demander un tarif" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {families.map((family) => (
        <div key={family.slug}>
          {families.length > 1 ? (
            <h3 className="border-b border-ink/70 pb-2 font-display text-[1.45rem] text-ink">
              {family.name}
            </h3>
          ) : null}
          <ul className="divide-y divide-line">
            {family.services.map((service) => (
              <li
                key={service.id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 py-4 sm:grid-cols-[1fr_auto_auto]"
              >
                <div>
                  <p className="font-medium text-ink">{service.name}</p>
                  {service.shortDescription ? (
                    <p className="mt-0.5 text-[13.5px] leading-snug text-cocoa">
                      {service.shortDescription}
                    </p>
                  ) : null}
                  <p className="mt-1 flex flex-wrap gap-x-4 text-[13.5px] text-cocoa">
                    <span className="inline-flex items-center gap-1.5">
                      <ClockIcon className="text-[15px] text-gold-deep" />
                      {formatDuration(service.durationMinutes)}
                    </span>
                    <span className="font-medium text-ink tabular-nums sm:hidden">
                      {formatServicePrice(service)}
                    </span>
                  </p>
                </div>
                <p className="hidden text-right text-[15px] font-medium text-ink tabular-nums sm:block">
                  {formatServicePrice(service)}
                </p>
                <a
                  href={service.booking.href}
                  {...(service.booking.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                  className="text-[14px] font-medium text-gold-deep underline-offset-4 hover:underline"
                >
                  Réserver
                  <span className="sr-only">
                    {` ${service.name}`}
                    {service.booking.external ? ' (ouvre WhatsApp)' : ''}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
