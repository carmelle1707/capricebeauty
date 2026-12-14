import type { AppointmentStatus } from './appointments.js';
import type { SettlementStatus } from './cash.js';

/** Fiches clientes : liste, fiche détaillée avec historique, doublons probables. */

export type CustomerSource = 'WEBSITE' | 'WHATSAPP' | 'PHONE' | 'WALK_IN' | 'SOCIAL' | 'OTHER';

export const CUSTOMER_SOURCE_LABELS: Readonly<Record<CustomerSource, string>> = {
  WEBSITE: 'Site',
  WHATSAPP: 'WhatsApp',
  PHONE: 'Téléphone',
  WALK_IN: 'Sur place',
  SOCIAL: 'Réseaux sociaux',
  OTHER: 'Saisie à l’accueil',
};

export interface CustomerSummaryDto {
  id: string;
  firstName: string;
  lastName: string | null;
  phoneE164: string | null;
  email: string | null;
  source: CustomerSource;
  createdAt: string;
  /** Rendez-vous terminés. */
  visits: number;
  lastVisitAt: string | null;
}

export interface CustomerListDto {
  data: CustomerSummaryDto[];
  /** Vrai si la liste a été coupée : affiner la recherche. */
  truncated: boolean;
}

export interface CustomerAppointmentDto {
  id: string;
  number: string;
  status: AppointmentStatus;
  startAt: string | null;
  label: string;
}

export interface CustomerSaleDto {
  id: string;
  number: string;
  createdAt: string;
  total: number;
  amountPaid: number;
  voided: boolean;
  settlement: SettlementStatus;
}

export interface CustomerOrderDto {
  id: string;
  reference: string;
  createdAt: string;
  status: 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  total: number;
}

export interface CustomerDetailDto extends CustomerSummaryDto {
  whatsappE164: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  notes: string | null;
  marketingConsent: boolean;
  updatedAt: string;
  /** Fiche absorbée par une autre (doublon fusionné) : elle ne se modifie plus. */
  mergedInto: { id: string; name: string } | null;
  /** Nombre de fiches en double fusionnées dans celle-ci. */
  mergedFromCount: number;
  stats: {
    upcoming: number;
    noShows: number;
    cancelled: number;
    /** Argent reçu de la cliente (encaissements et acomptes valides) moins l'argent rendu. */
    paid: number;
    /** Reste à payer sur ses tickets non annulés. */
    outstanding: number;
  };
  appointments: CustomerAppointmentDto[];
  sales: CustomerSaleDto[];
  orders: CustomerOrderDto[];
}

/** Fiche qui ressemble à une saisie : même téléphone, même e-mail ou nom proche. */
export interface CustomerCandidateDto extends CustomerSummaryDto {
  reason: 'PHONE' | 'EMAIL' | 'NAME';
}
