import type { Role } from '@caprice/types';

/** Espace d'arrivée de chaque rôle. */
export const ROLE_HOME: Readonly<Record<Role, string>> = {
  OWNER: '/direction',
  RECEPTIONIST: '/reception',
  SUPER_ADMIN: '/admin',
};

export const ACCOUNT_PATH = '/compte';

/** Préfixes de l'espace de gestion, protégés par `proxy.ts`. */
export const PROTECTED_PREFIXES = ['/direction', '/reception', '/admin', ACCOUNT_PATH] as const;

/**
 * Valide une adresse de retour après connexion : chemin interne uniquement,
 * pour empêcher toute redirection vers un site tiers (`//exemple.com`, `/\exemple.com`).
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return null;
  }
  return PROTECTED_PREFIXES.some((p) => value === p || value.startsWith(`${p}/`)) ? value : null;
}

/** Destination après connexion : retour demandé s'il correspond au rôle, sinon l'espace du rôle. */
export function landingPath(role: Role, mustChangePassword: boolean, next: string | null): string {
  if (mustChangePassword) return ACCOUNT_PATH;
  if (next && (next.startsWith(ROLE_HOME[role]) || next.startsWith(ACCOUNT_PATH))) return next;
  return ROLE_HOME[role];
}
