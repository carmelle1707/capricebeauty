import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';
import { IllustrationTag } from '@/components/illustration-tag';
import { IMAGES } from '@/content/images';
import { Container, Eyebrow } from './section-title';

/**
 * Aperçu de la galerie (composé d'après la page Galerie de la planche) : trois visuels en
 * format portrait, tous différents de ceux du Hero et des expertises.
 */
const ITEMS = [
  {
    media: IMAGES.gPerles,
    category: 'Tresses afro',
    className: 'col-span-2 aspect-square sm:aspect-[4/3] lg:col-span-1 lg:aspect-[4/5]',
    position: 'object-[55%_50%]',
  },
  {
    media: IMAGES.gOnglesFrench,
    category: 'Onglerie',
    className: 'aspect-[4/5]',
    position: 'object-center',
  },
  {
    media: IMAGES.gEnfantMains,
    category: 'Enfants',
    className: 'aspect-[4/5]',
    position: 'object-[50%_30%]',
  },
];

/** Visuels de cet aperçu, que les autres sections de l'accueil évitent de répéter. */
export const GALLERY_PREVIEW_MEDIA: readonly unknown[] = ITEMS.map((item) => item.media);

export function GalleryPreview() {
  return (
    <section aria-labelledby="galerie-titre" className="py-16 lg:py-24">
      <Container>
        <div
          data-reveal
          className="flex flex-col items-center text-center sm:flex-row sm:items-end sm:justify-between sm:text-left"
        >
          <div>
            <Eyebrow>Inspirations</Eyebrow>
            <h2
              id="galerie-titre"
              className="mt-3 font-display text-[2.1rem] leading-tight font-medium text-ink lg:text-[2.75rem]"
            >
              Galerie beauté
            </h2>
          </div>
          <Link
            href="/galerie"
            className="group mt-4 inline-flex items-center gap-2.5 text-[15px] font-medium text-ink sm:mt-0"
          >
            Voir toute la galerie
            <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-3 lg:mt-12 lg:grid-cols-3 lg:gap-5">
          {ITEMS.map((item) => (
            <li key={item.media.alt} className={item.className}>
              <figure
                data-curtain
                className="relative h-full w-full overflow-hidden rounded-[14px] bg-sand"
              >
                <Image
                  src={item.media.src}
                  alt={item.media.alt}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                  className={`object-cover ${item.position}`}
                />
                <IllustrationTag media={item.media} />
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-cream/90 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-ink uppercase">
                  {item.category}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
