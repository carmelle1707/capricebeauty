import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type PasswordResetIssued,
  type Role,
  ROLE_PERMISSIONS,
  type SessionSummary,
  type SessionUser,
} from '@caprice/types';
import {
  type ChangePasswordInput,
  type LoginInput,
  passwordContainsEmail,
  type ResetPasswordConfirmInput,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import type { Env } from '../../config/env.js';
import type { Prisma, User } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { generateOpaqueToken, hashToken } from './crypto.js';
import { computeLockUntil } from './lockout.js';
import { PasswordService } from './password.service.js';
import { type IssuedSession, SessionService } from './session.service.js';

export interface ClientMeta {
  ipAddress: string | null;
  userAgent: string | null;
}

const invalidCredentials = () =>
  new UnauthorizedException({
    code: 'INVALID_CREDENTIALS',
    message: 'Adresse e-mail ou mot de passe incorrect.',
  });

const tooManyAttempts = () =>
  new HttpException(
    { code: 'TOO_MANY_ATTEMPTS', message: 'Trop de tentatives. Réessayez dans quelques minutes.' },
    HttpStatus.TOO_MANY_REQUESTS,
  );

const passwordContainsEmailError = () =>
  new BadRequestException({
    code: 'VALIDATION_ERROR',
    message: 'Certaines informations sont invalides.',
    details: [
      { path: 'newPassword', message: 'Le mot de passe ne doit pas contenir votre identifiant.' },
    ],
  });

export function toSessionUser(
  user: Pick<User, 'id' | 'email' | 'displayName' | 'role' | 'mustChangePassword'>,
): SessionUser {
  const role = user.role;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role,
    mustChangePassword: user.mustChangePassword,
    permissions: [...ROLE_PERMISSIONS[role]],
  };
}

@Injectable()
export class AuthService {
  private readonly resetTtlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
    config: ConfigService<Env, true>,
  ) {
    this.resetTtlMs = config.get('PASSWORD_LINK_TTL_HOURS', { infer: true }) * 3_600_000;
  }

  async login(
    input: LoginInput,
    meta: ClientMeta,
  ): Promise<{ user: SessionUser; session: IssuedSession }> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const now = new Date();

    if (!user) {
      await this.passwords.verifyDummy(input.password);
      await this.audit.log({
        action: 'auth.login_failed',
        entityType: 'User',
        actor: null,
        after: { email: input.email, reason: 'unknown_account' },
      });
      throw invalidCredentials();
    }

    const actor = { id: user.id, role: user.role };

    if (user.lockedUntil && user.lockedUntil > now) {
      await this.passwords.verifyDummy(input.password);
      await this.audit.log({
        action: 'auth.login_locked',
        entityType: 'User',
        entityId: user.id,
        actor,
      });
      throw tooManyAttempts();
    }

    const valid = await this.passwords.verify(user.passwordHash, input.password);
    if (!valid) {
      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: { increment: 1 } },
        select: { failedLoginCount: true },
      });
      const lockedUntil = computeLockUntil(updated.failedLoginCount, now);
      if (lockedUntil) {
        await this.prisma.user.update({ where: { id: user.id }, data: { lockedUntil } });
      }
      await this.audit.log({
        action: 'auth.login_failed',
        entityType: 'User',
        entityId: user.id,
        actor,
        after: { failedLoginCount: updated.failedLoginCount, lockedUntil },
      });
      throw invalidCredentials();
    }

    if (!user.isActive) {
      await this.audit.log({
        action: 'auth.login_failed',
        entityType: 'User',
        entityId: user.id,
        actor,
        after: { reason: 'account_disabled' },
      });
      throw invalidCredentials();
    }

    return this.prisma.$transaction(async (tx) => {
      const fresh = await tx.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
      });
      const session = await this.sessions.create(user.id, meta, tx, undefined, input.rememberMe);
      await this.audit.log(
        {
          action: 'auth.login',
          entityType: 'Session',
          entityId: session.sessionId,
          actor,
          after: { persistent: session.persistent },
        },
        tx,
      );
      return { user: toSessionUser(fresh), session };
    });
  }

  async me(authUser: AuthUser): Promise<SessionUser> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: authUser.id } });
    return toSessionUser(user);
  }

  async changePassword(authUser: AuthUser, input: ChangePasswordInput): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: authUser.id } });
    const valid = await this.passwords.verify(user.passwordHash, input.currentPassword);
    if (!valid) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Certaines informations sont invalides.',
        details: [{ path: 'currentPassword', message: 'Mot de passe actuel incorrect.' }],
      });
    }
    if (passwordContainsEmail(input.newPassword, user.email)) throw passwordContainsEmailError();

    const passwordHash = await this.passwords.hash(input.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash, mustChangePassword: false, passwordChangedAt: new Date() },
      });
      const revoked = await this.sessions.revokeAllForUser(
        user.id,
        'password_changed',
        authUser.sessionId,
        tx,
      );
      await this.audit.log(
        {
          action: 'auth.password_changed',
          entityType: 'User',
          entityId: user.id,
          after: { otherSessionsRevoked: revoked },
        },
        tx,
      );
    });
  }

  /**
   * Émet un jeton de réinitialisation à usage unique et invalide les précédents.
   * Le jeton n'est renvoyé qu'une fois ; seule son empreinte est stockée.
   */
  async issuePasswordReset(
    userId: string,
    issuedById: string | null,
    db: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<PasswordResetIssued> {
    const token = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + this.resetTtlMs);
    await db.passwordResetToken.updateMany({
      where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
      data: { expiresAt: new Date() },
    });
    await db.passwordResetToken.create({
      data: { userId, tokenHash: hashToken(token), expiresAt, issuedById },
    });
    return { token, expiresAt: expiresAt.toISOString() };
  }

  async confirmPasswordReset(input: ResetPasswordConfirmInput): Promise<void> {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(input.token) },
      include: { user: true },
    });
    const invalid = () =>
      new BadRequestException({
        code: 'RESET_TOKEN_INVALID',
        message: 'Ce lien n’est plus valide. Demandez-en un nouveau.',
      });
    if (!record || record.usedAt || record.expiresAt <= new Date() || !record.user.isActive) {
      throw invalid();
    }
    if (passwordContainsEmail(input.newPassword, record.user.email)) {
      throw passwordContainsEmailError();
    }

    const passwordHash = await this.passwords.hash(input.newPassword);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (count === 0) throw invalid();
      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash,
          mustChangePassword: false,
          passwordChangedAt: new Date(),
          failedLoginCount: 0,
          lockedUntil: null,
        },
      });
      await this.sessions.revokeAllForUser(record.userId, 'password_reset', undefined, tx);
      await this.audit.log(
        {
          action: 'auth.password_reset_completed',
          entityType: 'User',
          entityId: record.userId,
          actor: { id: record.userId, role: record.user.role },
        },
        tx,
      );
    });
  }

  async logout(sessionId: string, actor: { id: string; role: Role }): Promise<void> {
    await this.sessions.revoke(sessionId, 'logout');
    await this.audit.log({
      action: 'auth.logout',
      entityType: 'Session',
      entityId: sessionId,
      actor,
    });
  }

  async logoutAll(authUser: AuthUser): Promise<void> {
    const count = await this.sessions.revokeAllForUser(authUser.id, 'logout_all');
    await this.audit.log({
      action: 'auth.logout_all',
      entityType: 'User',
      entityId: authUser.id,
      after: { sessionsRevoked: count },
    });
  }

  async listOwnSessions(authUser: AuthUser): Promise<SessionSummary[]> {
    const sessions = await this.sessions.listActive(authUser.id);
    return sessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt.toISOString(),
      lastUsedAt: s.lastUsedAt?.toISOString() ?? null,
      expiresAt: s.expiresAt.toISOString(),
      current: s.id === authUser.sessionId,
    }));
  }
}
