import type { AppointmentStatus } from './appointments.js';
import type { AppointmentMoneyDto, CashTotals } from './cash.js';

/** Rendez-vous planifié du jour, tel qu'il s'affiche à la réception. */
export interface TodayAppointmentDto extends AppointmentMoneyDto {
  id: string;
  reference: string;
  /** ISO, null si le créneau n'a pas d'heure (ne devrait pas arriver pour un RDV planifié). */
  startAt: string | null;
  endAt: string | null;
  status: AppointmentStatus;
  customer: { id: string; firstName: string; lastName: string | null; phoneE164: string | null };
  /** Prestation(s), ou famille / « à préciser ». */
  subject: string;
  /** Prestations du catalogue choisies, avec leur prix indicatif figé (passage en caisse). */
  services: { id: string; name: string; price: number | null }[];
  /** Employée affectée (nom de planning), si elle l'est. */
  employee: string | null;
  employeeId: string | null;
  /** Couleur de l'employée sur le planning, si elle en a une. */
  employeeColor: string | null;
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
    /** Net encaissé aujourd'hui (encaissements + acomptes - remboursements) ; null sans accès caisse. */
    collected: number | null;
  };
  appointments: TodayAppointmentDto[];
}

/**
 * Synthèse d'une période pour la patronne. Uniquement des enregistrements : le chiffre
 * d'affaires est l'argent réellement encaissé (caisse), jamais une estimation.
 */
export interface OverviewDto {
  /** Bornes incluses, AAAA-MM-JJ, fuseau du salon. */
  from: string;
  to: string;
  days: number;
  appointments: {
    completed: number;
    cancelled: number;
    noShow: number;
    /** Rendez-vous planifiés sur la période (hors demandes non traitées). */
    scheduled: number;
  };
  customersReceived: number;
  newCustomers: number;
  bookingRequests: number;
  orders: {
    count: number;
    /** Montant des commandes reçues (non annulées), en FCFA : ce n'est pas de l'argent encaissé. */
    amount: number;
  };
  /** Argent encaissé sur la période (paiements annulés exclus). */
  revenue: CashTotals;
  /** Par jour, du plus ancien au plus récent : rendez-vous terminés et net encaissé. */
  perDay: { date: string; completed: number; collected: number }[];
  /** Prestations les plus réalisées (rendez-vous terminés). */
  topServices: { label: string; count: number }[];
  /** Produits suivis en stock arrivés au seuil d'alerte. */
  lowStock: { id: string; name: string; stock: number; threshold: number }[];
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
