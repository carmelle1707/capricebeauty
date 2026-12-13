import type { StaticImageData } from 'next/image';
import { MEDIAS } from '@/content/medias';

/**
 * Vues du Hero (maquette, variante 02 : intérieur du salon). Chaque vue est soit une vraie
 * photo du salon, soit un emplacement explicitement marqué « Photo à venir ».
 * Avec une seule vue, le diaporama et ses repères n'apparaissent pas.
 *
 * Les photos viennent de `src/content/medias.ts`.
 */
export type HeroSlide =
  { kind: 'image'; image: StaticImageData; alt: string } | { kind: 'placeholder'; label: string };

export const HERO_SLIDES: HeroSlide[] = [
  { kind: 'image', image: MEDIAS.salonOnglerie.src, alt: MEDIAS.salonOnglerie.alt },
  { kind: 'image', image: MEDIAS.salonPedicure.src, alt: MEDIAS.salonPedicure.alt },
];
