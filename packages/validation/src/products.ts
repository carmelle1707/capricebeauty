import { z } from 'zod';
import { fcfaAmountSchema } from './money.js';
import { phoneSchema } from './phone.js';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

const quantity = (max: number) =>
  z
    .number({ error: 'Quantité requise.' })
    .int('Quantité en nombre entier.')
    .min(0, 'La quantité ne peut pas être négative.')
    .max(max, `${max} au maximum.`);

export const productCategorySchema = z.object({
  name: z.string().trim().min(2, 'Nom trop court.').max(60, '60 caractères au maximum.'),
  position: z.number().int().min(0).max(999).default(0),
  isPublic: z.boolean().default(true),
  isActive: z.boolean().default(true),
});
export type ProductCategoryInput = z.infer<typeof productCategorySchema>;

/** Produit complet (création et remplacement). Le stock ne se modifie que par mouvements. */
export const productSchema = z
  .object({
    categoryId: z.uuid('Catégorie invalide.'),
    name: z.string().trim().min(2, 'Nom trop court.').max(100, '100 caractères au maximum.'),
    description: optionalText(300),
    price: fcfaAmountSchema.refine((v) => v > 0, 'Indiquez le prix de vente.'),
    /** Prix d'achat : visible par la direction uniquement. */
    costPrice: fcfaAmountSchema.nullish().transform((v) => v ?? null),
    trackStock: z.boolean().default(true),
    lowStockThreshold: quantity(9999).default(0),
    position: z.number().int().min(0).max(999).default(0),
    isPublic: z.boolean().default(true),
    isActive: z.boolean().default(true),
  })
  .strict();
export type ProductInput = z.infer<typeof productSchema>;

/** À la création seulement : stock compté au départ (mouvement « stock initial »). */
export const productCreateSchema = productSchema
  .extend({ initialStock: quantity(99_999).default(0) })
  .strict();
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

/**
 * Mouvement de stock saisi à la main :
 * - entrée (réception fournisseur) : `quantity` unités ajoutées ;
 * - perte (casse, péremption) : `quantity` unités retirées, motif obligatoire ;
 * - inventaire : `quantity` = stock compté, l'écart est enregistré, motif obligatoire.
 */
export const STOCK_ENTRY_TYPES = ['PURCHASE', 'LOSS', 'ADJUSTMENT'] as const;
export type StockEntryType = (typeof STOCK_ENTRY_TYPES)[number];

export const STOCK_ENTRY_LABELS: Record<StockEntryType, string> = {
  PURCHASE: 'Entrée de stock',
  LOSS: 'Perte ou casse',
  ADJUSTMENT: 'Inventaire (stock compté)',
};

export const stockEntrySchema = z
  .object({
    type: z.enum(STOCK_ENTRY_TYPES, 'Type de mouvement inconnu.'),
    quantity: quantity(99_999),
    reason: optionalText(200),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.type !== 'ADJUSTMENT' && v.quantity === 0) {
      ctx.addIssue({ code: 'custom', path: ['quantity'], message: 'Indiquez une quantité.' });
    }
    if (v.type !== 'PURCHASE' && (!v.reason || v.reason.length < 3)) {
      ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Indiquez le motif.' });
    }
  });
export type StockEntryInput = z.infer<typeof stockEntrySchema>;

export const FULFILLMENT_METHODS = ['PICKUP', 'DELIVERY'] as const;
export type FulfillmentMethodInput = (typeof FULFILLMENT_METHODS)[number];

/** Nombre d'articles maximum d'une commande en ligne (au-delà : contacter le salon). */
export const ORDER_MAX_QUANTITY = 20;

/**
 * Commande envoyée depuis le site. Les prix ne viennent jamais du navigateur : le serveur les
 * relit dans le catalogue. Elle reste « reçue » tant que le salon ne l'a pas confirmée.
 */
export const orderRequestSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'Indiquez votre prénom.')
      .max(60, '60 caractères au maximum.'),
    lastName: optionalText(60),
    phone: phoneSchema,
    items: z
      .array(
        z
          .object({
            productId: z.uuid('Produit inconnu.'),
            quantity: z
              .number()
              .int()
              .min(1, 'Quantité minimale : 1.')
              .max(ORDER_MAX_QUANTITY, `${ORDER_MAX_QUANTITY} au maximum par produit.`),
          })
          .strict(),
      )
      .min(1, 'Votre panier est vide.')
      .max(30, 'Trop de produits dans une même commande.')
      .refine(
        (items) => new Set(items.map((i) => i.productId)).size === items.length,
        'Un même produit figure deux fois.',
      ),
    fulfillmentMethod: z.enum(FULFILLMENT_METHODS).default('PICKUP'),
    deliveryAddress: optionalText(200),
    note: optionalText(500),
    /** Champ piège invisible : rempli uniquement par les robots. */
    website: z.string().max(0, 'Requête refusée.').optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (
      v.fulfillmentMethod === 'DELIVERY' &&
      (!v.deliveryAddress || v.deliveryAddress.length < 5)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['deliveryAddress'],
        message: 'Indiquez l’adresse de livraison.',
      });
    }
  });
export type OrderRequestInput = z.infer<typeof orderRequestSchema>;
