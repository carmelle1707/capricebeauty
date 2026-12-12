import { hasPermission } from './permissions.js';
import type { Role } from './roles.js';

export type UserAction = 'update' | 'disable' | 'enable' | 'reset-password' | 'revoke-sessions';

/** Actions qu'un SUPER_ADMIN peut mener sur un compte OWNER ou SUPER_ADMIN (règle 8, docs/04). */
const PRIVILEGED_TARGET_ACTIONS: readonly UserAction[] = ['disable', 'revoke-sessions'];

/**
 * Qui peut agir sur quel compte depuis l'interface. Source unique : appliquée par l'API,
 * reprise par le site pour n'afficher que les actions possibles.
 * - Personne ne gère son propre compte ici (passer par « Mon compte »).
 * - Comptes RECEPTIONIST : `users:manage-staff` (direction, administration technique).
 * - Comptes OWNER / SUPER_ADMIN : `users:manage-owner`, et seulement désactiver ou couper
 *   les sessions (incident de sécurité). Réactiver ou réinitialiser passe par la CLI serveur :
 *   l'administration technique ne peut pas s'ouvrir un accès aux données métier.
 */
export function canManageUser(
  actor: { id: string; role: Role },
  target: { id: string; role: Role },
  action: UserAction,
): boolean {
  if (actor.id === target.id) return false;
  if (target.role === 'RECEPTIONIST') return hasPermission(actor.role, 'users:manage-staff');
  return (
    hasPermission(actor.role, 'users:manage-owner') && PRIVILEGED_TARGET_ACTIONS.includes(action)
  );
}
