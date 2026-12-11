import { PERMISSIONS, ROLE_PERMISSIONS } from '@caprice/types';
import { describe, expect, it } from 'vitest';

/** Permissions qui donnent accès à des données métier confidentielles. */
const BUSINESS = PERMISSIONS.filter(
  (p) =>
    !p.startsWith('users:') &&
    !p.startsWith('sessions:') &&
    !p.startsWith('system:') &&
    p !== 'audit:read-technical' &&
    p !== 'settings:read',
);

describe('matrice des rôles', () => {
  it('l’administration technique n’a aucune permission métier', () => {
    const leaked = ROLE_PERMISSIONS.SUPER_ADMIN.filter((p) => BUSINESS.includes(p));
    expect(leaked).toEqual([]);
  });

  it('la direction ne gère pas les comptes de direction et ne supervise pas le système', () => {
    expect(ROLE_PERMISSIONS.OWNER).not.toContain('users:manage-owner');
    expect(ROLE_PERMISSIONS.OWNER).not.toContain('system:health');
  });

  it('la réception n’a ni rapports complets, ni remboursements, ni gestion des comptes', () => {
    for (const p of [
      'reports:read',
      'payments:refund',
      'settings:update',
      'users:read',
      'audit:read-business',
      'products:read-cost',
    ] as const) {
      expect(ROLE_PERMISSIONS.RECEPTIONIST).not.toContain(p);
    }
  });

  it('chaque rôle ne référence que des permissions du catalogue, sans doublon', () => {
    for (const permissions of Object.values(ROLE_PERMISSIONS)) {
      expect(new Set(permissions).size).toBe(permissions.length);
      for (const p of permissions) expect(PERMISSIONS).toContain(p);
    }
  });
});
