import { IMAGES } from './images';
import type { Media } from './medias';

/**
 * Les quatre expertises des maquettes. `image` illustre la carte de l'accueil, `cover` celle
 * de la page Prestations (deux visuels différents, pour ne pas répéter la même photo).
 * Ce sont des visuels d'illustration (`src/content/images.ts`), à remplacer par les photos du
 * salon dès qu'elles existent.
 *
 * Les tarifs et le détail des prestations viennent du catalogue (Paramètres), pas d'ici.
 */
export interface Expertise {
  slug: string;
  name: string;
  /** Libellé court des vignettes mobiles (maquette : « Enfants »). */
  shortName: string;
  image: Media | null;
  cover: Media | null;
}

export const EXPERTISES: Expertise[] = [
  {
    slug: 'tresses-afro',
    name: 'Tresses afro',
    shortName: 'Tresses afro',
    image: IMAGES.servicesTresses,
    cover: IMAGES.hsTresses,
  },
  {
    slug: 'perruques',
    name: 'Perruques',
    shortName: 'Perruques',
    image: IMAGES.servicesPerruques,
    cover: IMAGES.hsPerruque,
  },
  {
    slug: 'onglerie',
    name: 'Onglerie',
    shortName: 'Onglerie',
    image: IMAGES.servicesOnglerie,
    cover: IMAGES.hsManucure,
  },
  {
    slug: 'coiffure-enfants',
    name: 'Coiffure enfants',
    shortName: 'Enfants',
    image: IMAGES.servicesEnfants,
    cover: IMAGES.hsEnfant,
  },
];
