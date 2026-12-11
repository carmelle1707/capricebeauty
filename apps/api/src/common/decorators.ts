import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import type { Permission } from '@caprice/types';
import type { AppRequest, AuthUser } from './auth-user.js';

export const IS_PUBLIC = 'caprice:isPublic';
export const IS_AUTHENTICATED_ONLY = 'caprice:authenticatedOnly';
export const REQUIRED_PERMISSIONS = 'caprice:requiredPermissions';
export const ANY_PERMISSIONS = 'caprice:anyPermissions';
export const SKIP_CSRF = 'caprice:skipCsrf';
export const ALLOW_PENDING_PASSWORD_CHANGE = 'caprice:allowPendingPasswordChange';

/** Route accessible sans connexion. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Route accessible à toute personne connectée, sans permission particulière. */
export const Authenticated = () => SetMetadata(IS_AUTHENTICATED_ONLY, true);

/** Exige TOUTES les permissions listées. */
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(REQUIRED_PERMISSIONS, permissions);

/** Exige AU MOINS UNE des permissions listées. */
export const RequireAnyPermission = (...permissions: Permission[]) =>
  SetMetadata(ANY_PERMISSIONS, permissions);

/**
 * Désactive la vérification CSRF. Réservé aux routes qui n'utilisent aucun cookie
 * d'authentification (connexion, confirmation de réinitialisation).
 */
export const SkipCsrf = () => SetMetadata(SKIP_CSRF, true);

/** Route utilisable tant que le changement de mot de passe obligatoire n'est pas fait. */
export const AllowPendingPasswordChange = () => SetMetadata(ALLOW_PENDING_PASSWORD_CHANGE, true);

/** Injecte l'utilisateur connecté. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const user = ctx.switchToHttp().getRequest<AppRequest>().user;
    if (!user) {
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Connexion requise.' });
    }
    return user;
  },
);
