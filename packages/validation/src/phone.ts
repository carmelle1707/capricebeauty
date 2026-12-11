import { z } from 'zod';

const CI_COUNTRY_CODE = '225';

/**
 * Plan de numérotation ivoirien à 10 chiffres (depuis 2021) :
 * mobiles 01, 05, 07 ; fixes 21, 25, 27.
 */
const CI_NATIONAL_NUMBER = /^(0[157]|2[157])\d{8}$/;

/** Longueur E.164 admise pour un numéro étranger (indicatif inclus). */
const INTERNATIONAL_NUMBER = /^[1-9]\d{7,14}$/;

/**
 * Normalise un numéro de téléphone au format E.164 (`+2250707070707`).
 *
 * Accepte les écritures courantes : `07 07 07 07 07`, `+225 07-07-07-07-07`,
 * `00225 0707070707`, `2250707070707`, ainsi que les numéros étrangers
 * précédés de `+` ou `00` (clientes de la diaspora).
 *
 * @returns le numéro normalisé, ou `null` s'il n'est pas valide.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.trim().replace(/[\s.\-()/]/g, '');
  if (compact === '') return null;

  let international: string | null = null;
  if (compact.startsWith('+')) international = compact.slice(1);
  else if (compact.startsWith('00')) international = compact.slice(2);

  if (international !== null) {
    if (!/^\d+$/.test(international)) return null;
    if (international.startsWith(CI_COUNTRY_CODE)) {
      const national = international.slice(CI_COUNTRY_CODE.length);
      return CI_NATIONAL_NUMBER.test(national) ? `+${CI_COUNTRY_CODE}${national}` : null;
    }
    return INTERNATIONAL_NUMBER.test(international) ? `+${international}` : null;
  }

  if (!/^\d+$/.test(compact)) return null;
  if (CI_NATIONAL_NUMBER.test(compact)) return `+${CI_COUNTRY_CODE}${compact}`;
  if (compact.length === 13 && compact.startsWith(CI_COUNTRY_CODE)) {
    const national = compact.slice(CI_COUNTRY_CODE.length);
    return CI_NATIONAL_NUMBER.test(national) ? `+${CI_COUNTRY_CODE}${national}` : null;
  }
  return null;
}

/** Champ téléphone : valide et renvoie la forme E.164. */
export const phoneSchema = z.string().transform((value, ctx) => {
  const normalized = normalizePhone(value);
  if (normalized === null) {
    ctx.addIssue({ code: 'custom', message: 'Numéro de téléphone invalide.' });
    return z.NEVER;
  }
  return normalized;
});

/** Numéro E.164 sans le `+`, tel qu'attendu par les liens `https://wa.me/<numéro>`. */
export function toWhatsAppNumber(e164: string): string {
  return e164.replace(/^\+/, '');
}
