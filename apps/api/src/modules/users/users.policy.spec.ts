import { describe, expect, it } from 'vitest';
import { canManageUser, type UserAction } from './users.policy.js';

const owner = { id: 'owner', role: 'OWNER' as const };
const owner2 = { id: 'owner2', role: 'OWNER' as const };
const reception = { id: 'reception', role: 'RECEPTIONIST' as const };
const reception2 = { id: 'reception2', role: 'RECEPTIONIST' as const };
const admin = { id: 'admin', role: 'SUPER_ADMIN' as const };
const admin2 = { id: 'admin2', role: 'SUPER_ADMIN' as const };

const ALL: UserAction[] = ['update', 'disable', 'enable', 'reset-password', 'revoke-sessions'];

describe('canManageUser', () => {
  it('la direction gère entièrement les comptes de réception', () => {
    for (const action of ALL) expect(canManageUser(owner, reception, action)).toBe(true);
  });

  it('l’administration technique gère les comptes de réception', () => {
    for (const action of ALL) expect(canManageUser(admin, reception, action)).toBe(true);
  });

  it('la réception ne gère aucun compte', () => {
    for (const action of ALL) {
      expect(canManageUser(reception, reception2, action)).toBe(false);
      expect(canManageUser(reception, owner, action)).toBe(false);
    }
  });

  it('la direction ne gère pas les autres comptes de direction ni l’administration', () => {
    for (const action of ALL) {
      expect(canManageUser(owner, owner2, action)).toBe(false);
      expect(canManageUser(owner, admin, action)).toBe(false);
    }
  });

  it('l’administration peut seulement désactiver un compte de direction ou couper ses sessions', () => {
    expect(canManageUser(admin, owner, 'disable')).toBe(true);
    expect(canManageUser(admin, owner, 'revoke-sessions')).toBe(true);
    expect(canManageUser(admin, owner, 'enable')).toBe(false);
    expect(canManageUser(admin, owner, 'reset-password')).toBe(false);
    expect(canManageUser(admin, owner, 'update')).toBe(false);
  });

  it('applique la même restriction entre administrateurs', () => {
    expect(canManageUser(admin, admin2, 'disable')).toBe(true);
    expect(canManageUser(admin, admin2, 'reset-password')).toBe(false);
  });

  it('personne ne se gère soi-même depuis l’administration des comptes', () => {
    for (const actor of [owner, reception, admin]) {
      for (const action of ALL) expect(canManageUser(actor, actor, action)).toBe(false);
    }
  });
});
