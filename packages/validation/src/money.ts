import { z } from 'zod';

/**
 * Plafond technique d'un montant unitaire : limite d'un entier PostgreSQL `integer`.
 * Ce n'est pas une règle commerciale.
 */
export const MAX_AMOUNT_FCFA = 2_147_483_647;

/**
 * Montant en FCFA (XOF) : entier, sans sous-unité.
 * Les montants à virgule sont refusés plutôt qu'arrondis silencieusement.
 */
export const fcfaAmountSchema = z
  .number({ error: 'Le montant doit être un nombre.' })
  .int({ error: 'Le montant en FCFA doit être un nombre entier.' })
  .min(0, { error: 'Le montant ne peut pas être négatif.' })
  .max(MAX_AMOUNT_FCFA, { error: 'Montant trop élevé.' });

/** Montant strictement positif (paiement, dépense, remboursement). */
export const positiveFcfaAmountSchema = fcfaAmountSchema.refine((value) => value > 0, {
  error: 'Le montant doit être supérieur à 0.',
});

export type FcfaAmount = z.infer<typeof fcfaAmountSchema>;
