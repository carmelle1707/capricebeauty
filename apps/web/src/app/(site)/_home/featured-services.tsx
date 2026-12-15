import type { PublicServiceCategoryDto, PublicSettingsDto } from '@caprice/types';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon, ClockIcon } from '@/components/brand/icons';
import { IllustrationTag } from '@/components/illustration-tag';
import { EXPERTISES } from '@/content/expertises';
import { GALLERY } from '@/content/gallery';
import type { Media } from '@/content/medias';
import { formatDuration, formatServicePrice } from '@/lib/service-format';
import { bookingLinkFor, whatsappHref } from '@/lib/site';
import { BookingButton } from '../_components/booking-button';
import { GALLERY_PREVIEW_MEDIA } from './gallery-preview';
import { Rail } from './rail';
import { Container, Eyebrow } from './section-title';

/** Nombre de cartes au plus. */
const MAX_CARDS = 8;

interface Card {
  key: string;
  title: string;
  family: string;
  media: Media | null;
  duration: string | null;
  price: string;
  booking: { href: string; external: boolean };
  bookingLabel: string;
}

/**
 * « Nos incontournables » : une rangée de prestations avec leur durée et leur tarif, dans
 * l'esprit des sélections « Meilleures ventes » de Beauty Supply Cosmetics.
 *
 * La sélection n'est pas inventée : ce sont les premières prestations de chaque famille, dans
 * l'ordre d'affichage que la patronne règle dans son catalogue (familles alternées). Aucun
 * badge « best-seller » : le site ne connaît pas les ventes réelles. Tant que le catalogue est
 * vide, la rangée présente les quatre familles avec « Tarif sur demande ».
 */
export function FeaturedServices({
  catalog,
  settings,
}: {
  catalog: PublicServiceCategoryDto[] | null;
  settings: PublicSettingsDto | null;
}) {
  const cards = buildCards(catalog, settings);
  const fromCatalog = cards.some((c) => c.duration !== null);

  return (
    <section aria-labelledby="incontournables-titre" className="py-14 lg:py-20">
      <Container>
        <div
          data-reveal
          className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left"
        >
          <div>
            <Eyebrow>Sélection du salon</Eyebrow>
            <h2
              id="incontournables-titre"
              className="mt-3 font-display text-[2rem] leading-tight font-medium text-ink lg:text-[2.6rem]"
            >
              Nos incontournables
            </h2>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-cocoa">
              {fromCatalog
                ? 'Une sélection de prestations du salon, avec leur durée et leur tarif.'
                : 'Les tarifs seront bientôt affichés ici. En attendant, demandez le vôtre.'}
            </p>
          </div>
          <Link
            href="/prestations"
            className="group inline-flex shrink-0 items-center gap-2 border-b border-gold-line/60 pb-1 text-[14px] font-medium text-ink hover:border-ink"
          >
            Toutes les prestations
            <ArrowRightIcon className="transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </Container>

      <div data-reveal className="mt-10 lg:mt-12">
        <Rail label="Prestations mises en avant">
          {cards.map((card) => (
            <li
              key={card.key}
              className="flex w-[74%] shrink-0 snap-start flex-col overflow-hidden rounded-[14px] border border-line/70 bg-white/80 sm:w-[44%] lg:w-[calc((100%-3*1.25rem)/4)]"
            >
              <div className="relative aspect-[4/4.4] overflow-hidden bg-sand">
                {card.media ? (
                  <>
                    <Image
                      src={card.media.src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 22vw, (min-width: 640px) 44vw, 74vw"
                      className="object-cover object-[50%_30%]"
                    />
                    <IllustrationTag media={card.media} />
                  </>
                ) : null}
                {fromCatalog ? (
                  <span className="absolute bottom-3 left-3 rounded-full bg-cream/90 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.12em] text-cocoa uppercase">
                    {card.family}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-[1.35rem] leading-tight text-ink italic">
                  {card.title}
                </h3>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-cocoa">
                  {card.duration ? (
                    <span className="inline-flex items-center gap-1.5">
                      <ClockIcon className="text-[1.05em] text-gold-deep" aria-hidden="true" />
                      {card.duration}
                    </span>
                  ) : null}
                  <span className="font-semibold text-ink">{card.price}</span>
                </p>
                <div className="mt-auto pt-5">
                  <BookingButton
                    {...card.booking}
                    variant="soft"
                    label={card.bookingLabel}
                    className="h-10 w-full text-[14px]"
                  />
                </div>
              </div>
            </li>
          ))}
        </Rail>
      </div>
    </section>
  );
}

function buildCards(
  catalog: PublicServiceCategoryDto[] | null,
  settings: PublicSettingsDto | null,
): Card[] {
  // Une photo différente par carte : celles de la galerie, famille par famille, sauf celles
  // déjà montrées par l'aperçu de la galerie plus bas sur l'accueil.
  const pools = new Map<string, Media[]>();
  for (const entry of GALLERY) {
    if (GALLERY_PREVIEW_MEDIA.includes(entry.media)) continue;
    pools.set(entry.family, [...(pools.get(entry.family) ?? []), entry.media]);
  }
  const used = new Map<string, number>();
  const nextMedia = (slug: string): Media | null => {
    const pool = pools.get(slug);
    if (!pool?.length) return EXPERTISES.find((e) => e.slug === slug)?.cover ?? null;
    const i = used.get(slug) ?? 0;
    used.set(slug, i + 1);
    return pool[i % pool.length] ?? null;
  };

  const categories = (catalog ?? []).filter((c) => c.services.length > 0);
  if (categories.length > 0) {
    const cards: Card[] = [];
    // Familles alternées : la 1re prestation de chaque famille, puis la 2e, etc.
    for (let round = 0; cards.length < MAX_CARDS; round++) {
      const batch = categories.flatMap((c) => {
        const s = c.services[round];
        return s ? [{ c, s }] : [];
      });
      if (batch.length === 0) break;
      for (const { c, s } of batch) {
        if (cards.length >= MAX_CARDS) break;
        cards.push({
          key: s.id,
          title: s.name,
          family: EXPERTISES.find((e) => e.slug === c.slug)?.shortName ?? c.name,
          media: nextMedia(c.slug),
          duration: formatDuration(s.durationMinutes),
          price: formatServicePrice(s) ?? 'Tarif sur demande',
          booking: bookingLinkFor(settings, `${s.name} (${c.name})`),
          bookingLabel: 'Réserver',
        });
      }
    }
    return cards;
  }

  // Catalogue encore vide (ou API indisponible) : les familles, sans tarif inventé.
  return EXPERTISES.map((e) => ({
    key: e.slug,
    title: e.name,
    family: e.shortName,
    media: nextMedia(e.slug),
    duration: null,
    price: 'Tarif sur demande',
    booking: settings?.whatsappE164
      ? {
          href: whatsappHref(
            settings.whatsappE164,
            `Bonjour ${settings.salonName}, je souhaite connaître vos tarifs pour : ${e.name}.`,
          ),
          external: true,
        }
      : { href: '/contact', external: false },
    bookingLabel: 'Demander un tarif',
  }));
}
