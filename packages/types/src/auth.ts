import type { Permission } from './permissions.js';
import type { Role } from './roles.js';

/** Profil de l'utilisateur connecté (`GET /auth/me`). */
export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  mustChangePassword: boolean;
  permissions: Permission[];
}

/** Compte vu par l'administration des utilisateurs. */
export interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface SessionSummary {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  current: boolean;
}

/** Réponse à une réinitialisation de mot de passe initiée par un responsable. */
export interface PasswordResetIssued {
  /** Jeton à usage unique, à transmettre à la personne (jamais stocké en clair). */
  token: string;
  expiresAt: string;
}

/** Noms des cookies d'authentification, partagés entre web et API. */
export const AUTH_COOKIES = {
  access: 'caprice_at',
  refresh: 'caprice_rt',
  /** Indicateur non sensible : permet au site de savoir qu'une session existe. */
  session: 'caprice_session',
  csrf: 'caprice_csrf',
} as const;

export const CSRF_HEADER = 'x-csrf-token';
