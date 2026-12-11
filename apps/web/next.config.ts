import type { NextConfig } from 'next';

/**
 * Adresse interne de l'API NestJS. Le navigateur ne la voit jamais : il appelle
 * `/api/v1/*` sur le domaine du site, et Next.js relaie vers l'API (même origine,
 * cookies httpOnly sans CORS).
 */
const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${apiInternalUrl}/api/v1/:path*` }];
  },
};

export default nextConfig;
