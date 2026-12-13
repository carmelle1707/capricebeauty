import { MEDIAS, type Media } from './medias';

/**
 * Réalisations présentées dans la Galerie, classées par famille (mêmes identifiants que les
 * familles de prestations, pour les filtres).
 *
 * Pour ajouter une photo : l'enregistrer dans `src/assets/medias`, la déclarer dans
 * `medias.ts`, puis l'ajouter ici. L'ajout depuis l'espace de gestion viendra avec le stockage
 * des fichiers (une étape ultérieure) ; ce fichier reste alors la base de départ.
 *
 * Les photos de l'intérieur du salon ne sont pas des réalisations : elles vont sur la page
 * « Le salon ».
 */
export interface GalleryEntry {
  media: Media;
  /** Identifiant de la famille : tresses-afro, perruques, onglerie, coiffure-enfants. */
  family: string;
}

export const GALLERY: GalleryEntry[] = [
  { media: MEDIAS.tressesLongues, family: 'tresses-afro' },
  { media: MEDIAS.onglesAmande, family: 'onglerie' },
  { media: MEDIAS.tressesChignon, family: 'tresses-afro' },
  { media: MEDIAS.enfantPerles, family: 'coiffure-enfants' },
  { media: MEDIAS.tressesEtoile, family: 'tresses-afro' },
  { media: MEDIAS.onglesFrench, family: 'onglerie' },
  { media: MEDIAS.vanillesDos, family: 'tresses-afro' },
];
