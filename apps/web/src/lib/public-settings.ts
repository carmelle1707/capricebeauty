import type { PublicSettingsDto } from '@caprice/types';
import { cacheLife, cacheTag } from 'next/cache';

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
  cacheLife('minutes');
  cacheTag('public-settings');

  try {
    const res = await fetch(`${apiInternalUrl}/api/v1/public/settings`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicSettingsDto;
  } catch {
    return null;
  }
}
