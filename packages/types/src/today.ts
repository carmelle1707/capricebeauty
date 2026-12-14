import type { AppointmentStatus } from './appointments.js';

/** Rendez-vous planifié du jour, tel qu'il s'affiche à la réception. */
export interface TodayAppointmentDto {
  id: string;
  reference: string;
  /** ISO, null si le créneau n'a pas d'heure (ne devrait pas arriver pour un RDV planifié). */
  startAt: string | null;
  endAt: string | null;
  status: AppointmentStatus;
  customer: { id: string; firstName: string; lastName: string | null; phoneE164: string | null };
  /** Prestation(s), ou famille / « à préciser ». */
  subject: string;
  /** Employée affectée, si elle l'est. */
  employee: string | null;
}

/** Activité du jour de la réception (fuseau du salon). Uniquement des données enregistrées. */
export interface TodayDto {
  /** AAAA-MM-JJ, fuseau du salon. */
  date: string;
  timeZone: string;
  counts: {
    /** Rendez-vous planifiés aujourd'hui, hors annulés. */
    appointments: number;
    /** Clientes accueillies aujourd'hui (arrivée enregistrée). */
    customersReceived: number;
    /** Demandes du site en attente de rappel. */
    pendingRequests: number;
    /** Commandes du site en attente ; null sans droit de lecture des commandes. */
    pendingOrders: number | null;
  };
  appointments: TodayAppointmentDto[];
}

/** Rendez-vous d'une journée (planning de la réception), annulés et absences compris. */
export interface DayAppointmentsDto {
  /** AAAA-MM-JJ, fuseau du salon. */
  date: string;
  /** Aujourd'hui dans le fuseau du salon, pour la navigation. */
  today: string;
  timeZone: string;
  appointments: TodayAppointmentDto[];
}
