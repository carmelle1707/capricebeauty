import { AUTH_COOKIES, CSRF_HEADER, type ApiErrorBody } from '@caprice/types';

/** Erreur renvoyée par l'API, au format uniforme `{ error: { code, message, details } }`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: { path: string; message: string }[],
  ) {
    super(message);
  }

  /** Message d'erreur associé à un champ du formulaire. */
  fieldError(path: string): string | undefined {
    return this.details?.find((d) => d.path === path)?.message;
  }
}

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
/** Codes 401 qui justifient une tentative de renouvellement de session. */
const REFRESHABLE = new Set(['UNAUTHENTICATED']);

function readCookie(name: string): string | undefined {
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

async function ensureCsrf(): Promise<string> {
  const existing = readCookie(AUTH_COOKIES.csrf);
  if (existing) return existing;
  const res = await fetch('/api/v1/auth/csrf', { credentials: 'same-origin' });
  const body = (await res.json()) as { token: string };
  return body.token;
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    return new ApiError(
      res.status,
      body.error.code,
      body.error.message,
      body.error.details as { path: string; message: string }[] | undefined,
    );
  } catch {
    return new ApiError(res.status, 'NETWORK_ERROR', 'Le serveur ne répond pas. Réessayez.');
  }
}

/** Un seul renouvellement à la fois, partagé par les requêtes simultanées. */
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const res = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { [CSRF_HEADER]: await ensureCsrf() },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Désactive le renouvellement automatique (connexion, renouvellement lui-même). */
  noRefresh?: boolean;
}

/**
 * Appel à l'API, même origine (Next relaie `/api/v1/*`). Les cookies httpOnly
 * voyagent automatiquement ; l'en-tête CSRF est ajouté aux requêtes modifiantes ;
 * un jeton d'accès expiré est renouvelé une fois, de façon transparente.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';

  const send = async () => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (UNSAFE.has(method)) headers[CSRF_HEADER] = await ensureCsrf();
    return fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  };

  let res: Response;
  try {
    res = await send();
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Connexion impossible. Vérifiez votre réseau.');
  }

  if (res.status === 401 && !options.noRefresh) {
    const error = await toApiError(res.clone());
    if (REFRESHABLE.has(error.code) && (await refreshSession())) {
      res = await send();
    }
  }

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
