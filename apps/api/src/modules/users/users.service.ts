import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PasswordResetIssued, SessionSummary, UserSummary } from '@caprice/types';
import type { CreateStaffUserInput, UpdateUserInput } from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { Prisma, type User } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from '../auth/auth.service.js';
import { generateOpaqueToken } from '../auth/crypto.js';
import { PasswordService } from '../auth/password.service.js';
import { SessionService } from '../auth/session.service.js';
import { canManageUser, type UserAction } from './users.policy.js';

export function toUserSummary(user: User): UserSummary {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

/** Champs suivis dans l'audit (jamais d'empreinte de mot de passe). */
function auditView(user: User) {
  return {
    email: user.email,
    displayName: user.displayName,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
  };
}

const notFound = () => new NotFoundException({ code: 'NOT_FOUND', message: 'Compte introuvable.' });

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly auth: AuthService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
  ) {}

  async list(): Promise<UserSummary[]> {
    const users = await this.prisma.user.findMany({
      orderBy: [{ role: 'asc' }, { displayName: 'asc' }],
    });
    return users.map(toUserSummary);
  }

  async get(id: string): Promise<UserSummary> {
    return toUserSummary(await this.findOrFail(id));
  }

  /**
   * Crée un compte de réception sans mot de passe connu : un lien à usage unique est émis
   * pour que la personne choisisse elle-même son mot de passe.
   */
  async createStaff(
    actor: AuthUser,
    input: CreateStaffUserInput,
  ): Promise<{ user: UserSummary; passwordSetup: PasswordResetIssued }> {
    // Mot de passe aléatoire jamais communiqué : le compte reste inutilisable tant que le lien n'est pas suivi.
    const unusableHash = await this.passwords.hash(generateOpaqueToken(32));
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            displayName: input.displayName,
            phone: input.phone ?? null,
            role: input.role,
            passwordHash: unusableHash,
            mustChangePassword: true,
          },
        });
        const passwordSetup = await this.auth.issuePasswordReset(user.id, actor.id, tx);
        await this.audit.log(
          { action: 'user.created', entityType: 'User', entityId: user.id, after: auditView(user) },
          tx,
        );
        return { user: toUserSummary(user), passwordSetup };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'EMAIL_TAKEN',
          message: 'Un compte existe déjà avec cette adresse e-mail.',
        });
      }
      throw error;
    }
  }

  async update(actor: AuthUser, id: string, input: UpdateUserInput): Promise<UserSummary> {
    const target = await this.authorize(actor, id, 'update');
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
        },
      });
      await this.audit.log(
        {
          action: 'user.updated',
          entityType: 'User',
          entityId: id,
          before: auditView(target),
          after: auditView(user),
        },
        tx,
      );
      return user;
    });
    return toUserSummary(updated);
  }

  async setActive(
    actor: AuthUser,
    id: string,
    active: boolean,
    reason: string,
  ): Promise<UserSummary> {
    const target = await this.authorize(actor, id, active ? 'enable' : 'disable');
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: active
          ? { isActive: true, failedLoginCount: 0, lockedUntil: null }
          : { isActive: false },
      });
      if (!active) await this.sessions.revokeAllForUser(id, 'account_disabled', undefined, tx);
      await this.audit.log(
        {
          action: active ? 'user.enabled' : 'user.disabled',
          entityType: 'User',
          entityId: id,
          before: auditView(target),
          after: auditView(user),
          reason,
        },
        tx,
      );
      return user;
    });
    return toUserSummary(updated);
  }

  async issuePasswordReset(actor: AuthUser, id: string): Promise<PasswordResetIssued> {
    await this.authorize(actor, id, 'reset-password');
    return this.prisma.$transaction(async (tx) => {
      const issued = await this.auth.issuePasswordReset(id, actor.id, tx);
      await this.audit.log(
        { action: 'user.password_reset_issued', entityType: 'User', entityId: id },
        tx,
      );
      return issued;
    });
  }

  async listSessions(id: string): Promise<SessionSummary[]> {
    await this.findOrFail(id);
    const sessions = await this.sessions.listActive(id);
    return sessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt.toISOString(),
      lastUsedAt: s.lastUsedAt?.toISOString() ?? null,
      expiresAt: s.expiresAt.toISOString(),
      current: false,
    }));
  }

  async revokeSessions(actor: AuthUser, id: string, reason: string): Promise<number> {
    await this.authorize(actor, id, 'revoke-sessions');
    const count = await this.sessions.revokeAllForUser(id, 'revoked_by_admin');
    await this.audit.log({
      action: 'user.sessions_revoked',
      entityType: 'User',
      entityId: id,
      after: { sessionsRevoked: count },
      reason,
    });
    return count;
  }

  private async findOrFail(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw notFound();
    return user;
  }

  private async authorize(actor: AuthUser, id: string, action: UserAction): Promise<User> {
    const target = await this.findOrFail(id);
    if (!canManageUser(actor, { id: target.id, role: target.role }, action)) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Vous ne pouvez pas effectuer cette action sur ce compte.',
      });
    }
    return target;
  }
}
