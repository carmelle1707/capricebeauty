import type { PublicProductCategoryDto } from '@caprice/types';
import { cacheLife, cacheTag } from 'next/cache';
import { RETRY_SOON } from './cache-profiles';

const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

/**
 * Boutique publiée (catégories visibles ayant des produits), lue côté serveur et mise en cache
 * quelques minutes. `null` si l'API ne répond pas : la page s'affiche quand même.
 */
export async function getPublicProducts(): Promise<PublicProductCategoryDto[] | null> {
  'use cache';
  cacheTag('public-products');
  const catalog = await fetchProducts();
  if (catalog) cacheLife('minutes');
  else cacheLife(RETRY_SOON);
  return catalog;
}

async function fetchProducts(): Promise<PublicProductCategoryDto[] | null> {
  try {
    const res = await fetch(`${apiInternalUrl}/api/v1/public/products`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicProductCategoryDto[];
  } catch {
    return null;
  }
}
