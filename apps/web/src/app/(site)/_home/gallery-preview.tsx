import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';
import { MEDIAS } from '@/content/medias';
import { Container, Eyebrow } from './section-title';

/**
 * Aperçu de la galerie (composé d'après la page Galerie de la planche) : trois réalisations
 * en format portrait, le format des vidéos d'origine, pour ne pas trop les agrandir.
 * Aucune n'est reprise ailleurs sur l'accueil.
 */
const ITEMS = [
  {
    media: MEDIAS.tressesChignon,
    category: 'Tresses afro',
    className: 'col-span-2 aspect-square sm:aspect-[4/3] lg:col-span-1 lg:aspect-[4/5]',
    position: 'object-[50%_65%]',
  },
  {
    media: MEDIAS.onglesFrench,
    category: 'Onglerie',
    className: 'aspect-[4/5]',
    position: 'object-center',
  },
  {
    media: MEDIAS.tressesEtoile,
    category: 'Tresses afro',
    className: 'aspect-[4/5]',
    position: 'object-[50%_35%]',
  },
];

export function GalleryPreview() {
  return (
    <section aria-labelledby="galerie-titre" className="py-16 lg:py-24">
      <Container>
        <div
          data-reveal
          className="flex flex-col items-center text-center sm:flex-row sm:items-end sm:justify-between sm:text-left"
        >
          <div>
            <Eyebrow>Nos réalisations</Eyebrow>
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
            <li key={item.media.alt} data-reveal className={item.className}>
              <figure className="relative h-full w-full overflow-hidden rounded-[14px] bg-sand">
                <Image
                  src={item.media.src}
                  alt={item.media.alt}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                  className={`object-cover ${item.position}`}
                />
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
