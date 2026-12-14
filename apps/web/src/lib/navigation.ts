import type { Role } from '@caprice/types';

/** Espace d'arrivée de chaque rôle. */
export const ROLE_HOME: Readonly<Record<Role, string>> = {
  OWNER: '/direction',
  RECEPTIONIST: '/reception',
  SUPER_ADMIN: '/admin',
};

export const ACCOUNT_PATH = '/compte';

/** Pictogramme d'une rubrique du menu latéral. */
export type SectionIcon =
  | 'inbox'
  | 'calendar'
  | 'clients'
  | 'cash'
  | 'bag'
  | 'sparkle'
  | 'box'
  | 'team'
  | 'key'
  | 'gear'
  | 'home';

export interface SpaceSection {
  href: string;
  label: string;
  description: string;
  icon: SectionIcon;
}

/**
 * Rubriques disponibles dans chaque espace (hors accueil et « Mon compte »).
 * N'y figurent que des écrans réellement utilisables : la planche montre aussi Planning ou
 * Rapports, qui apparaîtront ici quand ils existeront.
 */
export const SPACE_SECTIONS: Readonly<Record<Role, readonly SpaceSection[]>> = {
  OWNER: [
    {
      href: '/direction/rendez-vous',
      label: 'Rendez-vous',
      description: 'Planning du jour, arrivées et annulations',
      icon: 'calendar',
    },
    {
      href: '/direction/clientes',
      label: 'Clientes',
      description: 'Fiches, historique des visites et doublons',
      icon: 'clients',
    },
    {
      href: '/direction/caisse',
      label: 'Caisse',
      description: 'Tickets, encaissements, acomptes et remboursements',
      icon: 'cash',
    },
    {
      href: '/direction/demandes',
      label: 'Demandes',
      description: 'Demandes de rendez-vous reçues du site',
      icon: 'inbox',
    },
    {
      href: '/direction/commandes',
      label: 'Commandes',
      description: 'Commandes de produits reçues du site',
      icon: 'bag',
    },
    {
      href: '/direction/prestations',
      label: 'Prestations',
      description: 'Familles, tarifs et durées affichés sur le site',
      icon: 'sparkle',
    },
    {
      href: '/direction/produits',
      label: 'Produits & stock',
      description: 'Catalogue, prix, stock et visibilité sur le site',
      icon: 'box',
    },
    {
      href: '/direction/personnel',
      label: 'Personnel',
      description: 'Fiches de l’équipe, couleurs du planning, absences',
      icon: 'team',
    },
    {
      href: '/direction/equipe',
      label: 'Comptes',
      description: 'Comptes de la réception, liens d’activation',
      icon: 'key',
    },
    {
      href: '/direction/parametres',
      label: 'Paramètres',
      description: 'Coordonnées, horaires, fermetures et règles du salon',
      icon: 'gear',
    },
  ],
  RECEPTIONIST: [
    {
      href: '/reception/rendez-vous',
      label: 'Rendez-vous',
      description: 'Planning du jour, arrivées et annulations',
      icon: 'calendar',
    },
    {
      href: '/reception/clientes',
      label: 'Clientes',
      description: 'Retrouver une cliente, son historique, ses notes',
      icon: 'clients',
    },
    {
      href: '/reception/caisse',
      label: 'Caisse',
      description: 'Tickets, encaissements et acomptes du jour',
      icon: 'cash',
    },
    {
      href: '/reception/demandes',
      label: 'Demandes',
      description: 'Demandes de rendez-vous du site, à rappeler',
      icon: 'inbox',
    },
    {
      href: '/reception/commandes',
      label: 'Commandes',
      description: 'Commandes de produits du site, à préparer',
      icon: 'bag',
    },
    {
      href: '/reception/prestations',
      label: 'Prestations',
      description: 'Tarifs et durées à jour, pour répondre aux clientes',
      icon: 'sparkle',
    },
    {
      href: '/reception/produits',
      label: 'Produits & stock',
      description: 'Prix et stock, entrées et inventaires',
      icon: 'box',
    },
    {
      href: '/reception/personnel',
      label: 'Personnel',
      description: 'Qui travaille, absences à signaler',
      icon: 'team',
    },
  ],
  SUPER_ADMIN: [
    {
      href: '/admin/equipe',
      label: 'Comptes',
      description: 'Comptes de la réception, désactivation en cas d’incident',
      icon: 'team',
    },
  ],
};

/** Libellé de l'accueil de chaque espace dans le menu (planche 04 : « Accueil », « Dashboard »). */
export const HOME_LABEL: Readonly<Record<Role, string>> = {
  OWNER: 'Tableau de bord',
  RECEPTIONIST: 'Accueil',
  SUPER_ADMIN: 'Accueil',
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
