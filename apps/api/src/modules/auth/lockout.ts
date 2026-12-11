/** Nombre d'échecs consécutifs tolérés avant verrouillage. */
export const LOCKOUT_THRESHOLD = 5;
/** Durée maximale d'un verrouillage, en minutes. */
export const LOCKOUT_MAX_MINUTES = 60;

/**
 * Verrouillage progressif : 1 min au 5ᵉ échec, puis 2, 4, 8… plafonné à 60 min.
 * @returns la date de fin de verrouillage, ou `null` sous le seuil.
 */
export function computeLockUntil(failedCount: number, now: Date): Date | null {
  if (failedCount < LOCKOUT_THRESHOLD) return null;
  const minutes = Math.min(2 ** (failedCount - LOCKOUT_THRESHOLD), LOCKOUT_MAX_MINUTES);
  return new Date(now.getTime() + minutes * 60_000);
}
