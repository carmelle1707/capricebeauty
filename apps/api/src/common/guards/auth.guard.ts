import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_COOKIES } from '@caprice/types';
import { TokenService } from '../../modules/auth/token.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AppRequest } from '../auth-user.js';
import { IS_PUBLIC } from '../decorators.js';
import { getRequestContext } from '../request-context.js';

const unauthenticated = () =>
  new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Connexion requise.' });

/**
 * Authentifie chaque requête non publique à partir du cookie d'accès.
 * La session est vérifiée en base à chaque appel : une déconnexion, une révocation
 * ou une désactivation de compte prend effet immédiatement.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AppRequest>();
    const cookies = req.cookies as Record<string, string | undefined>;
    const token = cookies[AUTH_COOKIES.access];
    if (!token) throw unauthenticated();

    const payload = await this.tokens.verifyAccess(token);
    if (!payload) throw unauthenticated();

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      throw unauthenticated();
    }

    const user = {
      id: session.user.id,
      email: session.user.email,
      displayName: session.user.displayName,
      role: session.user.role,
      sessionId: session.id,
      mustChangePassword: session.user.mustChangePassword,
    };
    req.user = user;
    const ctx = getRequestContext();
    if (ctx) ctx.user = user;
    return true;
  }
}
