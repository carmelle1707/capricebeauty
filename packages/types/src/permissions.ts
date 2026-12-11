import type { Role } from './roles.js';

/**
 * Catalogue des permissions (`ressource:action`).
 * Source unique : docs/04-permissions.md. Les restrictions « ◐ » (plafonds, saisies du jour…)
 * sont des politiques appliquées dans les services, en plus de ces permissions.
 */
export const PERMISSIONS = [
  // Clientes
  'customers:read',
  'customers:create',
  'customers:update',
  'customers:merge',
  'customers:export',
  // Rendez-vous
  'appointments:read',
  'appointments:create',
  'appointments:update',
  'appointments:cancel',
  'appointments:no-show',
  // Personnel
  'employees:read',
  'employees:manage',
  // Prestations
  'services:read',
  'services:manage',
  // Produits et stock
  'products:read',
  'products:manage',
  'products:read-cost',
  'inventory:read',
  'inventory:adjust',
  // Commandes
  'orders:read',
  'orders:update-status',
  'orders:cancel',
  // Caisse
  'sales:create',
  'sales:finalize',
  'sales:discount',
  'sales:void',
  'payments:create',
  'payments:void',
  'payments:refund',
  'cash-closure:create',
  'cash-closure:read',
  // Dépenses
  'expenses:create',
  'expenses:read',
  'expenses:void',
  // Pilotage
  'reports:read',
  'reports:today',
  'reports:export',
  // Communication
  'requests:read',
  'requests:handle',
  'whatsapp:generate-link',
  'whatsapp:templates-manage',
  // Contenus
  'gallery:manage',
  'media:upload',
  // Paramètres
  'settings:read',
  'settings:update',
  // Comptes et sécurité
  'users:read',
  'users:manage-staff',
  'users:manage-owner',
  'sessions:revoke',
  'audit:read-business',
  'audit:read-technical',
  'system:health',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const RECEPTIONIST: readonly Permission[] = [
  'customers:read',
  'customers:create',
  'customers:update',
  'customers:merge',
  'appointments:read',
  'appointments:create',
  'appointments:update',
  'appointments:cancel',
  'appointments:no-show',
  'employees:read',
  'employees:manage',
  'services:read',
  'products:read',
  'inventory:read',
  'inventory:adjust',
  'orders:read',
  'orders:update-status',
  'orders:cancel',
  'sales:create',
  'sales:finalize',
  'sales:discount',
  'sales:void',
  'payments:create',
  'payments:void',
  'cash-closure:create',
  'cash-closure:read',
  'expenses:create',
  'reports:today',
  'requests:read',
  'requests:handle',
  'whatsapp:generate-link',
  'settings:read',
];

/** OWNER : tout le métier, sans les opérations réservées à l'administration technique. */
const OWNER: readonly Permission[] = PERMISSIONS.filter(
  (p) => p !== 'users:manage-owner' && p !== 'system:health',
);

/** SUPER_ADMIN : administration technique, aucun accès aux données métier. */
const SUPER_ADMIN: readonly Permission[] = [
  'settings:read',
  'users:read',
  'users:manage-staff',
  'users:manage-owner',
  'sessions:revoke',
  'audit:read-technical',
  'system:health',
];

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  OWNER,
  RECEPTIONIST,
  SUPER_ADMIN,
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Libellés français des rôles, pour l'interface. */
export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  OWNER: 'Direction',
  RECEPTIONIST: 'Réception',
  SUPER_ADMIN: 'Administration technique',
};
