import { z } from 'zod';
import { phoneSchema } from './phone.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

/** Créneau choisi par la réception : jour, heure de début (heure du salon) et durée. */
const slot = {
  date: z.string().trim().regex(DATE, 'Choisissez une date.'),
  time: z.string().trim().regex(TIME, 'Indiquez une heure (ex. 09:30).'),
  durationMinutes: z.coerce
    .number({ error: 'Indiquez une durée.' })
    .int('Durée en minutes entières.')
    .min(15, '15 minutes au minimum.')
    .max(720, '12 heures au maximum.'),
  /** Employée qui s'en occupe ; facultatif (« pas encore attribué »). */
  employeeId: z
    .uuid('Employée inconnue.')
    .nullish()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
};

/** Confirmer une demande du site : la réception fixe le créneau convenu avec la cliente. */
export const scheduleAppointmentSchema = z.object(slot).strict();
export type ScheduleAppointmentInput = z.infer<typeof scheduleAppointmentSchema>;

/** Canaux d'un rendez-vous saisi par la réception (le site passe par les demandes). */
export const DESK_CHANNELS = ['PHONE', 'WALK_IN', 'WHATSAPP', 'SOCIAL', 'OTHER'] as const;
export type DeskChannel = (typeof DESK_CHANNELS)[number];

export const DESK_CHANNEL_LABELS: Record<DeskChannel, string> = {
  PHONE: 'Téléphone',
  WALK_IN: 'Sur place',
  WHATSAPP: 'WhatsApp',
  SOCIAL: 'Réseaux sociaux',
  OTHER: 'Autre',
};

/** Rendez-vous pris par téléphone, sur place ou par message. */
export const createAppointmentSchema = z
  .object({
    firstName: z.string().trim().min(2, 'Indiquez le prénom.').max(60, '60 caractères au maximum.'),
    lastName: optionalText(60),
    phone: phoneSchema,
    channel: z.enum(DESK_CHANNELS, { error: 'Choisissez le canal.' }),
    serviceId: z
      .uuid('Prestation inconnue.')
      .nullish()
      .transform((v) => v ?? null),
    label: optionalText(120),
    ...slot,
    note: optionalText(500),
  })
  .strict()
  .refine((v) => v.serviceId || v.label, {
    path: ['label'],
    message: 'Choisissez une prestation ou décrivez-la.',
  });
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

/** Statuts qu'un changement manuel peut atteindre. */
export const TARGET_STATUSES = [
  'CHECKED_IN',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;
export type TargetStatus = (typeof TARGET_STATUSES)[number];

/**
 * Parcours d'un rendez-vous. Un rendez-vous terminé, annulé ou manqué ne bouge plus :
 * une erreur se corrige en créant un nouveau rendez-vous, l'historique reste intact.
 */
export const APPOINTMENT_TRANSITIONS: Readonly<Record<string, readonly TargetStatus[]>> = {
  REQUESTED: ['CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  CHECKED_IN: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export function canTransition(from: string, to: TargetStatus): boolean {
  return APPOINTMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export const appointmentStatusSchema = z
  .object({
    status: z.enum(TARGET_STATUSES, { error: 'Statut inconnu.' }),
    reason: optionalText(300),
  })
  .strict()
  .refine((v) => v.status !== 'CANCELLED' || (v.reason && v.reason.length >= 3), {
    path: ['reason'],
    message: 'Indiquez le motif de l’annulation.',
  });
export type AppointmentStatusInput = z.infer<typeof appointmentStatusSchema>;

/** Minutes depuis minuit d'une heure « HH:MM ». */
export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h! * 60 + m!;
}
