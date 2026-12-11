import { z } from 'zod';
import { emailSchema } from './auth.js';
import { phoneSchema } from './phone.js';

const displayNameSchema = z
  .string()
  .trim()
  .min(2, { error: 'Le nom doit contenir au moins 2 caractères.' })
  .max(80);

/**
 * Création d'un compte depuis l'interface.
 * Seul le rôle RECEPTIONIST est créable ici : OWNER et SUPER_ADMIN passent par la CLI serveur.
 */
export const createStaffUserSchema = z.object({
  email: emailSchema,
  displayName: displayNameSchema,
  phone: phoneSchema.optional(),
  role: z.literal('RECEPTIONIST'),
});
export type CreateStaffUserInput = z.infer<typeof createStaffUserSchema>;

export const updateUserSchema = z
  .object({
    displayName: displayNameSchema.optional(),
    phone: phoneSchema.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { error: 'Aucune modification fournie.' });
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

/** Motif obligatoire pour les actions sensibles (désactivation, révocation…). */
export const reasonSchema = z.object({
  reason: z.string().trim().min(3, { error: 'Merci d’indiquer un motif.' }).max(500),
});
export type ReasonInput = z.infer<typeof reasonSchema>;
