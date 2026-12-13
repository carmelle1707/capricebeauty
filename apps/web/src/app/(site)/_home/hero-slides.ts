import type { StaticImageData } from 'next/image';

/**
 * Vues du Hero (maquette, variante 02 : intérieur du salon). Chaque vue est soit une vraie
 * photo du salon, soit un emplacement explicitement marqué « Photo à venir ».
 * Avec une seule vue, le diaporama et ses repères n'apparaissent pas.
 *
 * Pour ajouter une photo : la placer dans `src/assets/medias/`, l'importer ici et remplacer
 * l'emplacement par `{ kind: 'image', image, alt: '…' }`.
 */
export type HeroSlide =
  { kind: 'image'; image: StaticImageData; alt: string } | { kind: 'placeholder'; label: string };

export const HERO_SLIDES: HeroSlide[] = [{ kind: 'placeholder', label: 'Intérieur du salon' }];
