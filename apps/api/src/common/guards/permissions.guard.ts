import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasPermission, type Permission } from '@caprice/types';
import type { AppRequest } from '../auth-user.js';
import {
  ALLOW_PENDING_PASSWORD_CHANGE,
  ANY_PERMISSIONS,
  IS_AUTHENTICATED_ONLY,
  IS_PUBLIC,
  REQUIRED_PERMISSIONS,
} from '../decorators.js';

const forbidden = () =>
  new ForbiddenException({ code: 'FORBIDDEN', message: 'Action non autorisée pour votre profil.' });

/**
 * Autorisation par permissions, **refus par défaut** : une route doit déclarer
 * @Public, @Authenticated, @RequirePermissions ou @RequireAnyPermission.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const user = context.switchToHttp().getRequest<AppRequest>().user;
    if (!user) throw forbidden();

    if (
      user.mustChangePassword &&
      !this.reflector.getAllAndOverride<boolean>(ALLOW_PENDING_PASSWORD_CHANGE, targets)
    ) {
      throw new ForbiddenException({
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Vous devez d’abord changer votre mot de passe.',
      });
    }

    const required = this.reflector.getAllAndOverride<Permission[] | undefined>(
      REQUIRED_PERMISSIONS,
      targets,
    );
    if (required) {
      if (required.every((p) => hasPermission(user.role, p))) return true;
      throw forbidden();
    }

    const any = this.reflector.getAllAndOverride<Permission[] | undefined>(
      ANY_PERMISSIONS,
      targets,
    );
    if (any) {
      if (any.some((p) => hasPermission(user.role, p))) return true;
      throw forbidden();
    }

    if (this.reflector.getAllAndOverride<boolean>(IS_AUTHENTICATED_ONLY, targets)) return true;

    // Route sans déclaration d'accès : refusée (et détectée par le test de couverture des routes).
    throw forbidden();
  }
}
