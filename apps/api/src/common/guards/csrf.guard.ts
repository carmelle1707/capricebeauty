import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_COOKIES, CSRF_HEADER } from '@caprice/types';
import type { AppRequest } from '../auth-user.js';
import { SKIP_CSRF } from '../decorators.js';
import { safeEqual } from '../../modules/auth/crypto.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protection CSRF par double soumission : pour toute requête qui modifie des données,
 * l'en-tête `x-csrf-token` doit reprendre la valeur du cookie `caprice_csrf`.
 * Un site tiers ne peut pas lire ce cookie, donc ne peut pas forger l'en-tête.
 * Complète `SameSite=Lax` (défense en profondeur).
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AppRequest>();
    if (SAFE_METHODS.has(req.method)) return true;

    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    const cookies = req.cookies as Record<string, string | undefined>;
    const cookie = cookies[AUTH_COOKIES.csrf];
    const header = req.header(CSRF_HEADER);
    if (!cookie || !header || !safeEqual(cookie, header)) {
      throw new ForbiddenException({
        code: 'CSRF_INVALID',
        message: 'Requête refusée. Rechargez la page et réessayez.',
      });
    }
    return true;
  }
}
