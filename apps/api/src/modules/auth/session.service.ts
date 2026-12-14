import { randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { generateOpaqueToken, hashToken } from './crypto.js';

/** Délai pendant lequel la réutilisation d'un jeton tout juste tourné est tolérée (onglets simultanés). */
const ROTATION_GRACE_MS = 30_000;

/** Durée d'une session sans « Se souvenir de moi » : une journée de travail, renouvelée à l'usage. */
const SHORT_SESSION_MS = 12 * 60 * 60 * 1000;

export interface IssuedSession {
  sessionId: string;
  userId: string;
  refreshToken: string;
  expiresAt: Date;
  /** Faux : cookies de session du navigateur (effacés à sa fermeture). */
  persistent: boolean;
}

const refreshRejected = (code = 'REFRESH_INVALID') =>
  new UnauthorizedException({ code, message: 'Session expirée. Merci de vous reconnecter.' });

@Injectable()
export class SessionService {
  private readonly ttlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    config: ConfigService<Env, true>,
  ) {
    this.ttlMs = config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 24 * 60 * 60 * 1000;
  }

  async create(
    userId: string,
    meta: { ipAddress: string | null; userAgent: string | null },
    db: PrismaService | Prisma.TransactionClient = this.prisma,
    familyId: string = randomUUID(),
    persistent = true,
  ): Promise<IssuedSession> {
    const refreshToken = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + (persistent ? this.ttlMs : SHORT_SESSION_MS));
    const session = await db.session.create({
      data: {
        userId,
        familyId,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt,
        persistent,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        lastUsedAt: new Date(),
      },
    });
    return { sessionId: session.id, userId, refreshToken, expiresAt, persistent };
  }

  /**
   * Rotation du jeton de rafraîchissement. Un jeton déjà tourné présenté de nouveau
   * (hors délai de grâce) signale un vol probable : toute la famille de sessions est révoquée.
   */
  async rotate(
    refreshToken: string,
    meta: { ipAddress: string | null; userAgent: string | null },
  ): Promise<IssuedSession> {
    const current = await this.prisma.session.findUnique({
      where: { refreshTokenHash: hashToken(refreshToken) },
      include: { user: { select: { isActive: true, role: true } } },
    });
    if (!current) throw refreshRejected();

    if (current.revokedAt) {
      const recentlyRotated =
        current.revokedReason === 'rotated' &&
        Date.now() - current.revokedAt.getTime() < ROTATION_GRACE_MS;
      if (recentlyRotated) throw refreshRejected('REFRESH_RACE');

      if (current.revokedReason === 'rotated') {
        await this.revokeFamily(current.familyId, 'reuse_detected');
        await this.audit.log({
          action: 'auth.refresh_reuse_detected',
          entityType: 'Session',
          entityId: current.id,
          actor: { id: current.userId, role: current.user.role },
          after: { familyId: current.familyId },
        });
      }
      throw refreshRejected();
    }

    if (current.expiresAt <= new Date() || !current.user.isActive) {
      await this.revoke(current.id, 'expired');
      throw refreshRejected();
    }

    return this.prisma.$transaction(async (tx) => {
      // Révocation conditionnelle : si deux rafraîchissements arrivent en même temps,
      // un seul obtient une nouvelle session.
      const { count } = await tx.session.updateMany({
        where: { id: current.id, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'rotated' },
      });
      if (count === 0) throw refreshRejected('REFRESH_RACE');
      return this.create(current.userId, meta, tx, current.familyId, current.persistent);
    });
  }

  async findByRefreshToken(refreshToken: string) {
    return this.prisma.session.findUnique({
      where: { refreshTokenHash: hashToken(refreshToken) },
      include: { user: { select: { role: true } } },
    });
  }

  async revoke(sessionId: string, reason: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  async revokeFamily(familyId: string, reason: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  /** Révoque toutes les sessions actives d'un compte, sauf éventuellement la session courante. */
  async revokeAllForUser(
    userId: string,
    reason: string,
    exceptSessionId?: string,
    db: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<number> {
    const { count } = await db.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
    return count;
  }

  listActive(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
