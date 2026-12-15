import { IMAGES } from './images';
import type { Media } from './medias';

/**
 * Photos de la Galerie, classées par famille (mêmes identifiants que les familles de
 * prestations, pour les filtres).
 *
 * Pour l'instant ce sont des visuels d'illustration (banques d'images, voir `images.ts`),
 * présentés comme des inspirations, jamais comme des réalisations du salon. Les vraies
 * réalisations s'ajoutent ici (déclarées dans `images.ts` ou `medias.ts`) ; l'ajout depuis
 * l'espace de gestion viendra avec le stockage des fichiers.
 *
 * L'ordre alterne les familles pour que la vue « Toutes » reste variée.
 */
export interface GalleryEntry {
  media: Media;
  /** Identifiant de la famille : tresses-afro, perruques, onglerie, coiffure-enfants. */
  family: string;
}

export const GALLERY: GalleryEntry[] = [
  { media: IMAGES.gBoxBraids, family: 'tresses-afro' },
  { media: IMAGES.gOnglesFrench, family: 'onglerie' },
  { media: IMAGES.gPerruqueLisse, family: 'perruques' },
  { media: IMAGES.gEnfantDos, family: 'coiffure-enfants' },
  { media: IMAGES.gCornrows, family: 'tresses-afro' },
  { media: IMAGES.gOnglesNude, family: 'onglerie' },
  { media: IMAGES.gPosePerruque, family: 'perruques' },
  { media: IMAGES.gMicro, family: 'tresses-afro' },
  { media: IMAGES.gEnfantMains, family: 'coiffure-enfants' },
  { media: IMAGES.gOnglesPastel, family: 'onglerie' },
  { media: IMAGES.gTressesMain, family: 'tresses-afro' },
  { media: IMAGES.gPerruqueBuste, family: 'perruques' },
  { media: IMAGES.gPerles, family: 'tresses-afro' },
  { media: IMAGES.gTressageEnfant, family: 'coiffure-enfants' },
  { media: IMAGES.gOnglesRoses, family: 'onglerie' },
  { media: IMAGES.gChignon, family: 'tresses-afro' },
  { media: IMAGES.hsPerruque, family: 'perruques' },
  { media: IMAGES.gRaies, family: 'tresses-afro' },
  { media: IMAGES.servicesEnfants, family: 'coiffure-enfants' },
];
