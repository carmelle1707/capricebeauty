/**
 * Réglages de mise en ligne, lus au build (variables d'environnement de l'hébergeur du site).
 *
 * - `SITE_URL` : adresse publique du site, sans barre finale (ex. https://caprice-beauty.netlify.app).
 * - `SITE_INDEXABLE` : `true` pour ouvrir le site aux moteurs de recherche. Absent ou autre
 *   valeur : le site reste en `noindex` (développement, préproduction, tant que les tarifs et
 *   les photos ne sont pas prêts).
 */
export const SITE_URL = process.env.SITE_URL?.replace(/\/+$/, '') || null;
export const SITE_INDEXABLE = process.env.SITE_INDEXABLE === 'true';

/** Pages publiques, dans l'ordre du menu : base du plan du site. */
export const PUBLIC_PATHS = [
  '/',
  '/prestations',
  '/produits',
  '/galerie',
  '/le-salon',
  '/contact',
] as const;
