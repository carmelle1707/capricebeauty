import type { PublicServiceCategoryDto } from '@caprice/types';
import { cacheLife, cacheTag } from 'next/cache';

const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

/**
 * Catalogue publié (familles et prestations visibles), lu côté serveur et mis en cache
 * quelques minutes. `null` si l'API ne répond pas : la page s'affiche quand même.
 */
export async function getPublicServices(): Promise<PublicServiceCategoryDto[] | null> {
  'use cache';
  cacheTag('public-services');
  const catalog = await fetchCatalog();
  // Un échec ne reste en cache que quelques secondes : le vrai catalogue revient dès que l'API répond.
  if (catalog) cacheLife('minutes');
  else cacheLife('seconds');
  return catalog;
}

async function fetchCatalog(): Promise<PublicServiceCategoryDto[] | null> {
  try {
    // Délai généreux : la page est régénérée en arrière-plan, les visiteuses n'attendent pas.
    const res = await fetch(`${apiInternalUrl}/api/v1/public/services`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicServiceCategoryDto[];
  } catch {
    return null;
  }
}
