import type { StaticImageData } from 'next/image';
import tressesAfro from '@/assets/medias/tresses-afro.png';

/**
 * Les quatre expertises des maquettes. Une seule photo existe pour l'instant ; les autres
 * gardent un emplacement « Photo à venir ». Pour ajouter une photo : la placer dans
 * `src/assets/medias/`, l'importer ici et remplir `image`.
 *
 * Les tarifs et le détail des prestations viendront du catalogue (Paramètres), pas d'ici.
 */
export interface Expertise {
  slug: string;
  name: string;
  /** Libellé court des vignettes mobiles (maquette : « Enfants »). */
  shortName: string;
  image: { src: StaticImageData; alt: string } | null;
}

export const EXPERTISES: Expertise[] = [
  {
    slug: 'tresses-afro',
    name: 'Tresses afro',
    shortName: 'Tresses afro',
    // Image extraite de la vidéo du salon (basse définition) : à remplacer par une vraie photo.
    image: {
      src: tressesAfro,
      alt: 'Nattes collées en étoile terminées par une queue de cheval bouclée, vues de dos',
    },
  },
  { slug: 'perruques', name: 'Perruques', shortName: 'Perruques', image: null },
  { slug: 'onglerie', name: 'Onglerie', shortName: 'Onglerie', image: null },
  { slug: 'coiffure-enfants', name: 'Coiffure enfants', shortName: 'Enfants', image: null },
];
