import { AUTH_COOKIES } from '@caprice/types';
import type { CookieOptions, Response } from 'express';
import { generateOpaqueToken } from './crypto.js';

/** Le cookie de rafraîchissement n'est envoyé qu'aux routes d'authentification. */
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export interface CookieSettings {
  secure: boolean;
  accessTtlSeconds: number;
}

function base(secure: boolean): CookieOptions {
  return { secure, sameSite: 'lax', path: '/' };
}

export function setAuthCookies(
  res: Response,
  settings: CookieSettings,
  tokens: {
    accessToken: string;
    refreshToken: string;
    refreshExpiresAt: Date;
    /** Faux : cookies de session, effacés à la fermeture du navigateur (« Se souvenir de moi » décoché). */
    persistent: boolean;
  },
  existingCsrf: string | undefined,
): void {
  const { secure } = settings;
  const lifetime: CookieOptions = tokens.persistent ? { expires: tokens.refreshExpiresAt } : {};
  res.cookie(AUTH_COOKIES.access, tokens.accessToken, {
    ...base(secure),
    httpOnly: true,
    ...(tokens.persistent ? { maxAge: settings.accessTtlSeconds * 1000 } : {}),
  });
  res.cookie(AUTH_COOKIES.refresh, tokens.refreshToken, {
    ...base(secure),
    httpOnly: true,
    path: REFRESH_COOKIE_PATH,
    ...lifetime,
  });
  res.cookie(AUTH_COOKIES.session, '1', { ...base(secure), httpOnly: true, ...lifetime });
  // Jeton CSRF stable pendant la session (évite les conflits entre onglets).
  res.cookie(AUTH_COOKIES.csrf, existingCsrf ?? generateOpaqueToken(24), {
    ...base(secure),
    httpOnly: false,
    ...lifetime,
  });
}

export function ensureCsrfCookie(
  res: Response,
  secure: boolean,
  existing: string | undefined,
): string {
  if (existing) return existing;
  const token = generateOpaqueToken(24);
  res.cookie(AUTH_COOKIES.csrf, token, { ...base(secure), httpOnly: false });
  return token;
}

export function clearAuthCookies(res: Response, secure: boolean): void {
  res.clearCookie(AUTH_COOKIES.access, { ...base(secure), httpOnly: true });
  res.clearCookie(AUTH_COOKIES.refresh, {
    ...base(secure),
    httpOnly: true,
    path: REFRESH_COOKIE_PATH,
  });
  res.clearCookie(AUTH_COOKIES.session, { ...base(secure), httpOnly: true });
  res.clearCookie(AUTH_COOKIES.csrf, { ...base(secure), httpOnly: false });
}
