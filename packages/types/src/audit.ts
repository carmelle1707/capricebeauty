import type { Role } from './roles.js';

export interface AuditLogDto {
  id: string;
  occurredAt: string;
  actorId: string | null;
  actorName: string | null;
  actorRole: Role | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  reason: string | null;
  ipAddress: string | null;
}

/**
 * Types d'entités dits « techniques » : seuls visibles par l'administration technique.
 * Tout le reste relève de l'audit métier (réservé à la direction).
 */
export const TECHNICAL_AUDIT_ENTITIES = ['User', 'Session', 'System'] as const;
