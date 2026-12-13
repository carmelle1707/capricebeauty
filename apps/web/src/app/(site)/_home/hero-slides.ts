import type { StaticImageData } from 'next/image';
import { MEDIAS } from '@/content/medias';

/**
 * Vues du Hero (planche 04 : un portrait de cliente en tresses). Chaque vue est soit une
 * vraie photo du salon, soit un emplacement explicitement marqué « Photo à venir ».
 * Avec une seule vue, le diaporama et ses repères n'apparaissent pas ; en ajouter une
 * seconde ici suffit à le réactiver.
 *
 * Les photos viennent de `src/content/medias.ts`.
 */
export type HeroSlide =
  { kind: 'image'; image: StaticImageData; alt: string } | { kind: 'placeholder'; label: string };

export const HERO_SLIDES: HeroSlide[] = [
  { kind: 'image', image: MEDIAS.tressesLongues.src, alt: MEDIAS.tressesLongues.alt },
];
