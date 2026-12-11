import { z } from 'zod';
import { emailSchema } from './auth.js';
import { fcfaAmountSchema } from './money.js';
import { phoneSchema } from './phone.js';

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const httpsUrl = z.url({ protocol: /^https$/, error: 'Adresse web invalide (https requis).' });

export const socialLinksSchema = z
  .object({
    instagram: httpsUrl.optional(),
    tiktok: httpsUrl.optional(),
    facebook: httpsUrl.optional(),
    youtube: httpsUrl.optional(),
    snapchat: httpsUrl.optional(),
  })
  .strict();

/** Fuseau IANA reconnu par le moteur JavaScript (ex. Africa/Abidjan). */
const timezoneSchema = z.string().refine(
  (tz) => {
    try {
      new Intl.DateTimeFormat('fr', { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  },
  { error: 'Fuseau horaire inconnu.' },
);

export const updateSalonSettingsSchema = z
  .object({
    salonName: z.string().trim().min(2).max(80),
    tagline: optionalText(160),
    addressLine: optionalText(200),
    district: optionalText(80),
    city: optionalText(80),
    country: z.string().length(2).toUpperCase(),
    phoneE164: phoneSchema.nullable(),
    whatsappE164: phoneSchema.nullable(),
    email: emailSchema.nullable(),
    googleMapsUrl: httpsUrl.nullable(),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    socialLinks: socialLinksSchema,
    currency: z.literal('XOF'),
    timezone: timezoneSchema,
    locale: z.string().min(2).max(10),
    bookingMinNoticeHours: z
      .number()
      .int()
      .min(0)
      .max(24 * 30)
      .nullable(),
    bookingMaxDaysAhead: z.number().int().min(1).max(365).nullable(),
    slotStepMinutes: z
      .number()
      .int()
      .refine((v) => [5, 10, 15, 20, 30, 60].includes(v), {
        error: 'Pas de créneau non pris en charge.',
      }),
    deliveryEnabled: z.boolean(),
    defaultDeliveryFee: fcfaAmountSchema.nullable(),
    receptionistMaxDiscountPercent: z.number().int().min(0).max(100).nullable(),
    receptionistCanVoidSameDay: z.boolean(),
    receiptFooter: optionalText(300),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { error: 'Aucune modification fournie.' });
export type UpdateSalonSettingsInput = z.infer<typeof updateSalonSettingsSchema>;

const minuteOfDay = z
  .number()
  .int()
  .min(0)
  .max(24 * 60);

export const openingHourSchema = z
  .object({
    weekday: z.number().int().min(1).max(7),
    isClosed: z.boolean(),
    isOnRequest: z.boolean().default(false),
    openMinute: minuteOfDay.nullable(),
    closeMinute: minuteOfDay.nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.isClosed || v.isOnRequest) return;
    if (v.openMinute === null && v.closeMinute === null) return; // non renseigné
    if (v.openMinute === null || v.closeMinute === null) {
      ctx.addIssue({ code: 'custom', message: 'Heures d’ouverture et de fermeture requises.' });
    } else if (v.closeMinute <= v.openMinute) {
      ctx.addIssue({
        code: 'custom',
        message: 'La fermeture doit suivre l’ouverture.',
        path: ['closeMinute'],
      });
    }
  });

/** Remplacement complet de la semaine : exactement 7 jours, chacun une seule fois. */
export const openingHoursSchema = z
  .array(openingHourSchema)
  .length(7, { error: 'Les 7 jours de la semaine sont requis.' })
  .refine((days) => new Set(days.map((d) => d.weekday)).size === 7, {
    error: 'Chaque jour doit apparaître une seule fois.',
  });
export type OpeningHoursInput = z.infer<typeof openingHoursSchema>;

export const closureDaySchema = z.object({
  date: z.iso.date({ error: 'Date attendue au format AAAA-MM-JJ.' }),
  reason: z.string().trim().max(200).nullable().optional(),
});
export type ClosureDayInput = z.infer<typeof closureDaySchema>;
