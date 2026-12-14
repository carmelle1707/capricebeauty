import { z } from 'zod';
import { fcfaAmountSchema, positiveFcfaAmountSchema } from './money.js';

/**
 * Caisse : moyens de paiement, ventes (tickets), encaissements, acomptes, remboursements.
 * Les montants sont des FCFA entiers ; un enregistrement financier ne se modifie jamais :
 * il s'annule avec un motif, ou se rembourse.
 */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

const motif = z
  .string({ error: 'Indiquez un motif.' })
  .trim()
  .min(3, 'Indiquez un motif (3 caractères au moins).')
  .max(300, '300 caractères au maximum.');

export const PAYMENT_METHOD_TYPES = [
  'CASH',
  'MOBILE_MONEY',
  'CARD',
  'BANK_TRANSFER',
  'OTHER',
] as const;
export type PaymentMethodTypeInput = (typeof PAYMENT_METHOD_TYPES)[number];

/** Moyen de paiement accepté par le salon : saisi par la direction, jamais prédéfini. */
export const paymentMethodSchema = z
  .object({
    label: z.string().trim().min(2, 'Nom trop court.').max(40, '40 caractères au maximum.'),
    type: z.enum(PAYMENT_METHOD_TYPES, { error: 'Choisissez un type.' }),
    isActive: z.boolean().default(true),
    position: z.number().int().min(0).max(99).default(0),
  })
  .strict();
export type PaymentMethodInput = z.infer<typeof paymentMethodSchema>;

const methodId = z.uuid('Choisissez un moyen de paiement.');
const externalReference = optionalText(80);

/** Ligne d'un ticket : prestation (prix réellement facturé) ou produit (prix du catalogue). */
export const saleLineSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('SERVICE'),
      serviceId: z.uuid('Prestation invalide.'),
      variantId: z.uuid().nullish(),
      unitPrice: fcfaAmountSchema,
      quantity: z.number().int().min(1).max(20).default(1),
    })
    .strict(),
  z
    .object({
      type: z.literal('PRODUCT'),
      productId: z.uuid('Produit invalide.'),
      quantity: z.number().int().min(1, 'Quantité invalide.').max(999, '999 au maximum.'),
    })
    .strict(),
]);
export type SaleLineInput = z.infer<typeof saleLineSchema>;

export const firstPaymentSchema = z
  .object({ methodId, amount: positiveFcfaAmountSchema, externalReference })
  .strict();

/**
 * Ticket de caisse, clôturé à l'enregistrement. Depuis un rendez-vous, la cliente est celle du
 * rendez-vous et ses acomptes sont rattachés au ticket. Un premier encaissement est facultatif.
 */
export const createSaleSchema = z
  .object({
    appointmentId: z.uuid().nullish(),
    customerId: z.uuid().nullish(),
    items: z
      .array(saleLineSchema)
      .min(1, 'Ajoutez au moins une prestation ou un produit.')
      .max(30, '30 lignes au maximum.'),
    discount: fcfaAmountSchema.default(0),
    note: optionalText(300),
    payment: firstPaymentSchema.nullish(),
  })
  .strict();
export type CreateSaleInput = z.infer<typeof createSaleSchema>;

/** Encaissement sur un ticket, ou acompte sur un rendez-vous. */
export const createPaymentSchema = z
  .object({
    kind: z.enum(['PAYMENT', 'DEPOSIT']),
    saleId: z.uuid().nullish(),
    appointmentId: z.uuid().nullish(),
    methodId,
    amount: positiveFcfaAmountSchema,
    externalReference,
  })
  .strict()
  .refine((v) => (v.kind === 'PAYMENT' ? !!v.saleId : !!v.appointmentId), {
    path: ['kind'],
    message: 'Un encaissement vise un ticket, un acompte vise un rendez-vous.',
  });
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const refundSchema = z
  .object({ amount: positiveFcfaAmountSchema, methodId, reason: motif })
  .strict();
export type RefundInput = z.infer<typeof refundSchema>;

export const voidSchema = z.object({ reason: motif }).strict();

/** Encaissement sur une commande du site (retrait ou livraison). */
export const orderPaymentSchema = z
  .object({ methodId, amount: positiveFcfaAmountSchema, externalReference })
  .strict();
export type OrderPaymentInput = z.infer<typeof orderPaymentSchema>;
export type VoidInput = z.infer<typeof voidSchema>;

export type Settlement = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUNDED' | 'PARTIALLY_REFUNDED';

/**
 * Statut de règlement d'un ticket à partir des sommes valides : `received` = encaissements et
 * acomptes, `refunded` = remboursements.
 */
export function settlementOf(total: number, received: number, refunded: number): Settlement {
  const net = received - refunded;
  if (refunded > 0) return net > 0 ? 'PARTIALLY_REFUNDED' : 'REFUNDED';
  if (net <= 0) return total === 0 ? 'PAID' : 'UNPAID';
  return net >= total ? 'PAID' : 'PARTIALLY_PAID';
}

/**
 * Clôture d'une journée de caisse : fond de caisse du matin et espèces comptées le soir.
 * L'écart (compté − attendu) doit être expliqué dans la note ; le contrôle est fait par l'API,
 * seule à connaître l'attendu.
 */
export const closeCashDaySchema = z
  .object({
    date: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide.'),
    openingFloat: fcfaAmountSchema.default(0),
    countedCash: fcfaAmountSchema,
    note: optionalText(300),
  })
  .strict();
export type CloseCashDayInput = z.infer<typeof closeCashDaySchema>;

/** Espèces attendues dans le tiroir : fond + espèces reçues − espèces rendues. */
export function expectedCashOf(
  openingFloat: number,
  movements: { kind: 'PAYMENT' | 'DEPOSIT' | 'REFUND'; amount: number }[],
): number {
  return movements.reduce(
    (sum, m) => sum + (m.kind === 'REFUND' ? -m.amount : m.amount),
    openingFloat,
  );
}
