import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';
import { MediaPlaceholder } from '@/components/media-placeholder';
import { Container, Eyebrow } from './section-title';

/**
 * Aperçu de la galerie (composé d'après la page Galerie de la planche). Aucune réalisation
 * photographiée n'est encore disponible : chaque case est un emplacement nommé par
 * catégorie, à remplacer par les photos du salon.
 */
const ITEMS = [
  {
    label: 'Tresses afro',
    className: 'col-span-2 aspect-[16/10] lg:col-span-1 lg:row-span-2 lg:aspect-auto',
  },
  { label: 'Perruques', className: 'aspect-square lg:aspect-auto' },
  { label: 'Onglerie', className: 'aspect-square lg:aspect-auto' },
  { label: 'Coiffure enfants', className: 'col-span-2 aspect-[2/1] lg:aspect-auto' },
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

        <ul className="mt-10 grid grid-cols-2 gap-3 lg:mt-12 lg:h-[560px] lg:grid-cols-[1.25fr_1fr_1fr] lg:grid-rows-2 lg:gap-4">
          {ITEMS.map((item) => (
            <li key={item.label} data-reveal className={item.className}>
              <MediaPlaceholder label={item.label} className="h-full w-full rounded-[14px]" />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
