import { MEDIAS, type Media } from './medias';

/**
 * Les quatre expertises des maquettes. Perruques n'a pas encore de photo : elle garde un
 * emplacement « Photo à venir ». Pour en ajouter une, l'enregistrer
 * dans `src/content/medias.ts` puis remplir `image`.
 *
 * Les tarifs et le détail des prestations viendront du catalogue (Paramètres), pas d'ici.
 */
export interface Expertise {
  slug: string;
  name: string;
  /** Libellé court des vignettes mobiles (maquette : « Enfants »). */
  shortName: string;
  image: Media | null;
}

export const EXPERTISES: Expertise[] = [
  {
    slug: 'tresses-afro',
    name: 'Tresses afro',
    shortName: 'Tresses afro',
    // Pas tressesLongues : c'est déjà la photo du Hero.
    image: MEDIAS.tressesEtoile,
  },
  { slug: 'perruques', name: 'Perruques', shortName: 'Perruques', image: null },
  { slug: 'onglerie', name: 'Onglerie', shortName: 'Onglerie', image: MEDIAS.onglesAmande },
  {
    slug: 'coiffure-enfants',
    name: 'Coiffure enfants',
    shortName: 'Enfants',
    image: MEDIAS.enfantPerles,
  },
];
