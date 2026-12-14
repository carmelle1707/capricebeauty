import type { MetadataRoute } from 'next';
import { PUBLIC_PATHS, SITE_INDEXABLE, SITE_URL } from '@/lib/deployment';

/** Plan du site : uniquement quand le site est ouvert aux moteurs et que son adresse est connue. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_INDEXABLE || !SITE_URL) return [];
  return PUBLIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path === '/' ? '' : path}`,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : 0.7,
  }));
}
