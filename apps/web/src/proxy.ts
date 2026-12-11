import { AUTH_COOKIES } from '@caprice/types';
import { type NextRequest, NextResponse } from 'next/server';

/**
 * Filtre de confort : sans indicateur de session, l'espace de gestion renvoie vers la
 * connexion au lieu d'afficher un écran vide. La sécurité réelle est assurée par l'API,
 * qui vérifie la session et les permissions à chaque requête.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(AUTH_COOKIES.session)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = '/connexion';
  url.search = '';
  url.searchParams.set('suivant', request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/direction/:path*', '/reception/:path*', '/admin/:path*', '/compte/:path*'],
};
