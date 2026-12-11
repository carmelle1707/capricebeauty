import { Injectable } from '@nestjs/common';
import {
  type AuditLogDto,
  hasPermission,
  type Paginated,
  type Role,
  TECHNICAL_AUDIT_ENTITIES,
} from '@caprice/types';
import type { AuditQuery } from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { getRequestContext } from '../../common/request-context.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Clés jamais conservées dans le journal, même hachées. */
const SECRET_KEYS = new Set(['passwordHash', 'refreshTokenHash', 'tokenHash', 'password', 'token']);

export interface AuditEntry {
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  /** Auteur explicite ; par défaut l'utilisateur de la requête. `null` = système / CLI. */
  actor?: { id: string; role: Role } | null;
}

type Db = PrismaService | Prisma.TransactionClient;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value instanceof Date) return value.toISOString();
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => !SECRET_KEYS.has(key))
        .map(([key, v]) => [key, redact(v)]),
    );
  }
  return value;
}

function toJson(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (value === undefined || value === null) return Prisma.DbNull;
  return redact(value) as Prisma.InputJsonValue;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Écrit une entrée d'audit. Passer `db` (client de transaction) pour que l'entrée
   * soit enregistrée — ou annulée — avec l'opération qu'elle décrit.
   */
  async log(entry: AuditEntry, db: Db = this.prisma): Promise<void> {
    const ctx = getRequestContext();
    const actor =
      entry.actor !== undefined
        ? entry.actor
        : ctx?.user
          ? { id: ctx.user.id, role: ctx.user.role }
          : null;

    await db.auditLog.create({
      data: {
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        before: toJson(entry.before),
        after: toJson(entry.after),
        reason: entry.reason ?? null,
        actorId: actor?.id ?? null,
        actorRole: actor?.role ?? null,
        ipAddress: ctx?.ipAddress ?? null,
        userAgent: ctx?.userAgent ?? null,
        requestId: ctx?.requestId ?? null,
      },
    });
  }

  /**
   * Consultation du journal. Sans la permission d'audit métier, seules les entités
   * techniques (comptes, sessions, système) sont visibles.
   */
  async list(viewer: AuthUser, query: AuditQuery): Promise<Paginated<AuditLogDto>> {
    const technicalOnly = !hasPermission(viewer.role, 'audit:read-business');
    const technical: readonly string[] = TECHNICAL_AUDIT_ENTITIES;

    if (technicalOnly && query.entityType && !technical.includes(query.entityType)) {
      return { data: [], nextCursor: null };
    }

    const where: Prisma.AuditLogWhereInput = {
      ...(query.entityType
        ? { entityType: query.entityType }
        : technicalOnly
          ? { entityType: { in: [...technical] } }
          : {}),
      ...(query.entityId ? { entityId: query.entityId } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.action ? { action: { startsWith: query.action } } : {}),
      ...(query.from || query.to
        ? {
            occurredAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    const rows = await this.prisma.auditLog.findMany({
      where,
      include: { actor: { select: { displayName: true } } },
      // UUID v7 : l'ordre des identifiants suit l'ordre chronologique.
      orderBy: { id: 'desc' },
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const page = rows.slice(0, query.limit);
    return {
      data: page.map((row) => ({
        id: row.id,
        occurredAt: row.occurredAt.toISOString(),
        actorId: row.actorId,
        actorName: row.actor?.displayName ?? null,
        actorRole: row.actorRole,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        before: row.before,
        after: row.after,
        reason: row.reason,
        ipAddress: row.ipAddress,
      })),
      nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
    };
  }
}
