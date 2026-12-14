import type { Role } from '@caprice/types';

/** Espace d'arrivée de chaque rôle. */
export const ROLE_HOME: Readonly<Record<Role, string>> = {
  OWNER: '/direction',
  RECEPTIONIST: '/reception',
  SUPER_ADMIN: '/admin',
};

export const ACCOUNT_PATH = '/compte';

export interface SpaceSection {
  href: string;
  label: string;
  description: string;
}

/**
 * Rubriques disponibles dans chaque espace (hors accueil et « Mon compte »).
 * N'y figurent que des écrans réellement utilisables.
 */
export const SPACE_SECTIONS: Readonly<Record<Role, readonly SpaceSection[]>> = {
  OWNER: [
    {
      href: '/direction/demandes',
      label: 'Demandes',
      description: 'Demandes de rendez-vous reçues du site',
    },
    {
      href: '/direction/commandes',
      label: 'Commandes',
      description: 'Commandes de produits reçues du site',
    },
    {
      href: '/direction/prestations',
      label: 'Prestations',
      description: 'Familles, tarifs et durées affichés sur le site',
    },
    {
      href: '/direction/produits',
      label: 'Produits',
      description: 'Catalogue, prix, stock et visibilité sur le site',
    },
    {
      href: '/direction/equipe',
      label: 'Équipe',
      description: 'Comptes de la réception, liens d’activation',
    },
    {
      href: '/direction/parametres',
      label: 'Paramètres',
      description: 'Coordonnées, horaires, fermetures et règles du salon',
    },
  ],
  RECEPTIONIST: [
    {
      href: '/reception/demandes',
      label: 'Demandes',
      description: 'Demandes de rendez-vous du site, à rappeler',
    },
    {
      href: '/reception/commandes',
      label: 'Commandes',
      description: 'Commandes de produits du site, à préparer',
    },
    {
      href: '/reception/prestations',
      label: 'Prestations',
      description: 'Tarifs et durées à jour, pour répondre aux clientes',
    },
    {
      href: '/reception/produits',
      label: 'Produits',
      description: 'Prix et stock, entrées et inventaires',
    },
  ],
  SUPER_ADMIN: [
    {
      href: '/admin/equipe',
      label: 'Comptes',
      description: 'Comptes de la réception, désactivation en cas d’incident',
    },
  ],
};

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
