import type { MetadataRoute } from 'next';
import { SITE_INDEXABLE, SITE_URL } from '@/lib/deployment';

/** Espaces de gestion et connexion : jamais indexés, même une fois le site ouvert. */
const PRIVATE = ['/direction', '/reception', '/admin', '/compte', '/connexion', '/api/'];

export default function robots(): MetadataRoute.Robots {
  if (!SITE_INDEXABLE) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: PRIVATE },
    ...(SITE_URL ? { sitemap: `${SITE_URL}/sitemap.xml` } : {}),
  };
}
