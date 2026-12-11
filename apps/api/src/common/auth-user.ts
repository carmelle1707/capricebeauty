import type { Role } from '@caprice/types';
import type { Request } from 'express';

/** Utilisateur authentifié, attaché à la requête par l'AuthGuard. */
export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  sessionId: string;
  mustChangePassword: boolean;
}

export interface AppRequest extends Request {
  user?: AuthUser;
}
