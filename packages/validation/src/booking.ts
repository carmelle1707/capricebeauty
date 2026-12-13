import { z } from 'zod';
import { phoneSchema } from './phone.js';

/** Moments de la journée proposés à la cliente (souhait, pas un créneau réservé). */
export const TIME_PREFERENCES = ['ANY', 'MORNING', 'AFTERNOON', 'EVENING'] as const;
export type TimePreference = (typeof TIME_PREFERENCES)[number];

export const TIME_PREFERENCE_LABELS: Record<TimePreference, string> = {
  ANY: 'Peu importe',
  MORNING: 'Plutôt le matin',
  AFTERNOON: 'Plutôt l’après-midi',
  EVENING: 'Plutôt en fin de journée',
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

/**
 * Demande de rendez-vous envoyée depuis le site. Ce n'est pas une réservation : aucun
 * créneau n'est bloqué, la réception confirme ensuite avec la cliente.
 *
 * La cliente choisit soit une prestation du catalogue (`serviceId`), soit une famille
 * (`familySlug`), soit rien (« à préciser »).
 */
export const bookingRequestSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'Indiquez votre prénom.')
      .max(60, '60 caractères au maximum.'),
    lastName: optionalText(60),
    phone: phoneSchema,
    serviceId: z
      .uuid('Prestation inconnue.')
      .nullish()
      .transform((v) => v ?? null),
    familySlug: z
      .string()
      .trim()
      .max(80)
      .regex(/^[a-z0-9-]*$/, 'Famille inconnue.')
      .nullish()
      .transform((v) => (v ? v : null)),
    requestedDate: z
      .string()
      .trim()
      // Champ facultatif : vide accepté (formulaire), sinon AAAA-MM-JJ.
      .refine((v) => v === '' || DATE.test(v), 'Date invalide.')
      .nullish()
      .transform((v) => (v ? v : null)),
    timePreference: z.enum(TIME_PREFERENCES).default('ANY'),
    message: optionalText(500),
    /** Champ piège invisible : rempli uniquement par les robots. */
    website: z.string().max(0, 'Requête refusée.').optional(),
  })
  .strict();

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

/** Ajoute `days` jours à une date AAAA-MM-JJ (calcul en UTC, sans effet de fuseau). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Délai maximum d'une demande : au-delà, la cliente recontacte le salon plus tard. */
export const BOOKING_MAX_DAYS_AHEAD = 180;
