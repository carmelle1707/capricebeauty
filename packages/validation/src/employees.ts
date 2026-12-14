import { z } from 'zod';
import { normalizePhone } from './phone.js';

/**
 * Fiches du personnel (coiffeuses, onglerie…). Une employée n'a pas forcément de compte : la fiche
 * sert au planning (qui fait quoi, quand) et au blocage des doubles réservations.
 */

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

/**
 * Couleurs du planning : peu nombreuses, sourdes, distinctes entre elles et lisibles sur le crème.
 * Toujours accompagnées du nom de l'employée (jamais la couleur seule).
 */
export const EMPLOYEE_COLORS = [
  { value: '#A8552F', label: 'Cuivre' },
  { value: '#5F6E2E', label: 'Olive' },
  { value: '#7A4A6E', label: 'Prune' },
  { value: '#2F6577', label: 'Océan' },
  { value: '#A87A1C', label: 'Ocre' },
  { value: '#A94D66', label: 'Rose' },
  { value: '#4C566E', label: 'Ardoise' },
  { value: '#4F7D62', label: 'Sauge' },
] as const;
export type EmployeeColor = (typeof EMPLOYEE_COLORS)[number]['value'];
const COLOR_VALUES = EMPLOYEE_COLORS.map((c) => c.value) as [EmployeeColor, ...EmployeeColor[]];

export const employeeSchema = z
  .object({
    firstName: z
      .string({ error: 'Indiquez le prénom.' })
      .trim()
      .min(2, 'Indiquez le prénom.')
      .max(60, '60 caractères au maximum.'),
    lastName: optionalText(60),
    /** Nom court affiché sur le planning ; le prénom par défaut. */
    displayName: optionalText(30),
    phone: z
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
      }),
    jobTitle: optionalText(60),
    color: z
      .enum(COLOR_VALUES, { error: 'Choisissez une couleur de la liste.' })
      .nullish()
      .transform((v) => v ?? null),
    hiredOn: z
      .string()
      .trim()
      .regex(DATE, 'Date invalide.')
      .nullish()
      .or(z.literal(''))
      .transform((v) => (v ? v : null)),
    notes: optionalText(500),
    /** Une employée qui quitte le salon est désactivée, jamais supprimée (historique). */
    isActive: z.boolean().default(true),
  })
  .strict()
  .transform((v) => ({ ...v, displayName: v.displayName ?? v.firstName }));
export type EmployeeInput = z.infer<typeof employeeSchema>;

/** Absence sur des journées entières (congé, maladie, formation), bornes incluses. */
export const absenceSchema = z
  .object({
    startDate: z
      .string({ error: 'Choisissez le premier jour.' })
      .trim()
      .regex(DATE, 'Choisissez le premier jour.'),
    endDate: z
      .string({ error: 'Choisissez le dernier jour.' })
      .trim()
      .regex(DATE, 'Choisissez le dernier jour.'),
    reason: optionalText(200),
  })
  .strict()
  .refine((v) => v.endDate >= v.startDate, {
    path: ['endDate'],
    message: 'Le dernier jour doit suivre le premier.',
  });
export type AbsenceInput = z.infer<typeof absenceSchema>;

/** Attribuer (ou retirer) l'employée d'un rendez-vous. */
export const assignEmployeeSchema = z
  .object({
    employeeId: z
      .uuid('Employée inconnue.')
      .nullish()
      .transform((v) => v ?? null),
  })
  .strict();
export type AssignEmployeeInput = z.infer<typeof assignEmployeeSchema>;
