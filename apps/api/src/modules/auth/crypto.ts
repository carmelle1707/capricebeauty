import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** Jeton opaque aléatoire (256 bits par défaut), encodé en base64url. */
export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** Empreinte SHA-256 : seule forme stockée des jetons (rafraîchissement, réinitialisation). */
export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/** Comparaison en temps constant de deux chaînes. */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Mot de passe temporaire lisible (sans caractères ambigus), conforme à la politique.
 * Utilisé uniquement par la CLI serveur ; il doit être changé à la première connexion.
 */
export function generateTemporaryPassword(length = 20): string {
  const bytes = randomBytes(length);
  let out = '';
  for (const byte of bytes) out += PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length];
  return out;
}
