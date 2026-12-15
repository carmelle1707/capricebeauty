import type { PublicSettingsDto } from '@caprice/types';
import { cacheLife, cacheTag } from 'next/cache';
import { RETRY_SOON } from './cache-profiles';

const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

/**
 * Paramètres publics du salon (coordonnées, horaires, réseaux), lus côté serveur.
 *
 * Mis en cache quelques minutes : une modification faite dans les Paramètres apparaît sur
 * le site au plus tard après une minute de revalidation. Si l'API ne répond pas, le site
 * s'affiche quand même, sans les informations du salon (`null`), plutôt que d'échouer.
 */
export async function getPublicSettings(): Promise<PublicSettingsDto | null> {
  'use cache';
  cacheTag('public-settings');
  const settings = await fetchSettings();
  // Un échec n'est gardé qu'une trentaine de secondes : les coordonnées reviennent dès que l'API
  // répond (voir cache-profiles.ts).
  if (settings) cacheLife('minutes');
  else cacheLife(RETRY_SOON);
  return settings;
}

async function fetchSettings(): Promise<PublicSettingsDto | null> {
  try {
    const res = await fetch(`${apiInternalUrl}/api/v1/public/settings`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as Omit<PublicSettingsDto, 'paymentMethods'> &
      Partial<Pick<PublicSettingsDto, 'paymentMethods'>>;
    // Une API plus ancienne que le site (déploiements décalés) ne renvoie pas encore ce champ.
    return { ...body, paymentMethods: body.paymentMethods ?? [] };
  } catch {
    return null;
  }
}
