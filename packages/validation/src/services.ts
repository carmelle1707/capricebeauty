import { z } from 'zod';
import { fcfaAmountSchema } from './money.js';

/** Mêmes valeurs que `PRICE_TYPES` de @caprice/types et l'enum Prisma `PriceType`. */
const PRICE_TYPES = ['FIXED', 'FROM', 'RANGE', 'ON_QUOTE'] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `${max} caractères au maximum.` })
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));

export const serviceCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: 'Nom trop court.' })
    .max(60, { error: '60 caractères au maximum.' }),
  description: optionalText(300),
  position: z.number().int().min(0).max(999).default(0),
  isPublic: z.boolean().default(true),
  isActive: z.boolean().default(true),
});
export type ServiceCategoryInput = z.infer<typeof serviceCategorySchema>;

/**
 * Prestation complète (création et remplacement). Le tarif suit son mode :
 * - prix fixe / « à partir de » : un montant ;
 * - fourchette : un minimum et un maximum supérieur ;
 * - sur devis : aucun montant.
 */
export const serviceSchema = z
  .object({
    categoryId: z.uuid({ error: 'Catégorie invalide.' }),
    name: z
      .string()
      .trim()
      .min(2, { error: 'Nom trop court.' })
      .max(100, { error: '100 caractères au maximum.' }),
    shortDescription: optionalText(200),
    priceType: z.enum(PRICE_TYPES, { error: 'Mode de tarif inconnu.' }),
    price: fcfaAmountSchema.nullable(),
    priceMax: fcfaAmountSchema.nullable(),
    durationMinutes: z
      .number({ error: 'Durée requise.' })
      .int({ error: 'Durée en minutes entières.' })
      .min(5, { error: '5 minutes au minimum.' })
      .max(12 * 60, { error: '12 heures au maximum.' }),
    position: z.number().int().min(0).max(999).default(0),
    isPublic: z.boolean().default(true),
    isActive: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    if (v.priceType === 'ON_QUOTE') {
      if (v.price !== null || v.priceMax !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: 'Une prestation sur devis n’a pas de montant.',
        });
      }
      return;
    }
    if (v.price === null) {
      ctx.addIssue({ code: 'custom', path: ['price'], message: 'Montant requis.' });
    }
    if (v.priceType === 'RANGE') {
      if (v.priceMax === null) {
        ctx.addIssue({ code: 'custom', path: ['priceMax'], message: 'Montant maximum requis.' });
      } else if (v.price !== null && v.priceMax <= v.price) {
        ctx.addIssue({
          code: 'custom',
          path: ['priceMax'],
          message: 'Le maximum doit dépasser le minimum.',
        });
      }
    } else if (v.priceMax !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['priceMax'],
        message: 'Le maximum ne sert qu’aux fourchettes.',
      });
    }
  });
export type ServiceInput = z.infer<typeof serviceSchema>;

/** Identifiant lisible dans les adresses : « Tresses afro » → « tresses-afro ». */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
