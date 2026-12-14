import type { AppointmentStatus } from '@caprice/types';

/** Couleur des pastilles de statut (planche 04 : vert « Confirmé », ambre « En cours »). */
export const STATUS_TONE: Record<AppointmentStatus, string> = {
  REQUESTED: 'bg-sand text-cocoa',
  CONFIRMED: 'bg-success/10 text-success',
  CHECKED_IN: 'bg-gold/15 text-gold-deep',
  IN_PROGRESS: 'bg-gold/15 text-gold-deep',
  COMPLETED: 'bg-success/10 text-success',
  CANCELLED: 'bg-danger/10 text-danger',
  NO_SHOW: 'bg-danger/10 text-danger',
};
