import type { StaticImageData } from 'next/image';
import { IMAGES } from '@/content/images';

/**
 * Vues du Hero (planche 04 : un portrait de cliente en tresses). Chaque vue est soit une
 * photo, soit un emplacement explicitement marqué « Photo à venir ». Avec une seule vue, le
 * diaporama et ses repères n'apparaissent pas.
 *
 * Pour l'instant : trois visuels d'illustration (`src/content/images.ts`), marqués comme tels
 * à l'écran. La première vue est l'image prioritaire de la page (LCP).
 */
export type HeroSlide =
  | { kind: 'image'; image: StaticImageData; alt: string; illustration?: boolean }
  | { kind: 'placeholder'; label: string };

export const HERO_SLIDES: HeroSlide[] = [
  IMAGES.heroTresses,
  IMAGES.heroKnotless,
  IMAGES.heroNaturel,
].map((media) => ({
  kind: 'image',
  image: media.src,
  alt: media.alt,
  illustration: media.illustration,
}));
