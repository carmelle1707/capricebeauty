import { z } from 'zod';
import { normalizePhone } from './phone.js';

/**
 * Fiches clientes saisies par la réception ou la direction. Le téléphone (forme E.164) est la clé
 * anti-doublon : facultatif, car une cliente de passage peut refuser de le donner, mais conseillé.
 */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

const optionalPhone = z
  .string()
  .trim()
  .nullish()
  .transform((value, ctx) => {
    if (!value) return null;
    const normalized = normalizePhone(value);
    if (normalized === null) {
      ctx.addIssue({ code: 'custom', message: 'Numéro de téléphone invalide.' });
      return z.NEVER;
    }
    return normalized;
  });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Jours maximum par mois (29 février admis : seul le jour et le mois sont connus). */
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const customerSchema = z
  .object({
    firstName: z
      .string({ error: 'Indiquez le prénom.' })
      .trim()
      .min(2, 'Indiquez le prénom.')
      .max(60, '60 caractères au maximum.'),
    lastName: optionalText(60),
    phone: optionalPhone,
    /** Numéro WhatsApp s'il diffère du téléphone. */
    whatsapp: optionalPhone,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(120, '120 caractères au maximum.')
      .nullish()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || EMAIL.test(v), 'Adresse e-mail invalide.'),
    birthDay: z.number().int().min(1, 'Jour invalide.').max(31, 'Jour invalide.').nullish(),
    birthMonth: z.number().int().min(1, 'Mois invalide.').max(12, 'Mois invalide.').nullish(),
    notes: optionalText(1000),
    marketingConsent: z.boolean().default(false),
  })
  .strict()
  .transform((v) => ({ ...v, birthDay: v.birthDay ?? null, birthMonth: v.birthMonth ?? null }))
  .refine((v) => (v.birthDay === null) === (v.birthMonth === null), {
    path: ['birthDay'],
    message: 'Indiquez le jour et le mois, ou aucun des deux.',
  })
  .refine((v) => v.birthDay === null || v.birthDay <= DAYS_IN_MONTH[v.birthMonth! - 1]!, {
    path: ['birthDay'],
    message: 'Ce jour n’existe pas dans ce mois.',
  });
export type CustomerInput = z.infer<typeof customerSchema>;

/** Fusion : la fiche `sourceId` (doublon) est absorbée par la fiche de l'URL. */
export const mergeCustomerSchema = z
  .object({
    sourceId: z.uuid('Choisissez la fiche en double.'),
    reason: z
      .string({ error: 'Indiquez un motif.' })
      .trim()
      .min(3, 'Indiquez un motif (3 caractères au moins).')
      .max(300, '300 caractères au maximum.'),
  })
  .strict();
export type MergeCustomerInput = z.infer<typeof mergeCustomerSchema>;

/** Chiffres d'une recherche (au moins 4) : on cherche alors aussi dans les téléphones. */
export function phoneDigits(query: string): string | null {
  const digits = query.replace(/\D/g, '');
  return digits.length >= 4 ? digits : null;
}
