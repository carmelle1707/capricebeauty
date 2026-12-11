/**
 * Rôles applicatifs. Doit rester aligné avec l'énumération `Role` du schéma Prisma
 * (un test de l'API vérifie cette correspondance).
 */
export const ROLES = ['SUPER_ADMIN', 'OWNER', 'RECEPTIONIST'] as const;

export type Role = (typeof ROLES)[number];
