/** Caisse : moyens de paiement, tickets, encaissements, acomptes et remboursements (FCFA). */

export type PaymentMethodType = 'CASH' | 'MOBILE_MONEY' | 'CARD' | 'BANK_TRANSFER' | 'OTHER';

export const PAYMENT_METHOD_TYPE_LABELS: Readonly<Record<PaymentMethodType, string>> = {
  CASH: 'Espèces',
  MOBILE_MONEY: 'Mobile money',
  CARD: 'Carte bancaire',
  BANK_TRANSFER: 'Virement',
  OTHER: 'Autre',
};

export interface PaymentMethodDto {
  id: string;
  label: string;
  type: PaymentMethodType;
  isActive: boolean;
  position: number;
}

export type PaymentKind = 'PAYMENT' | 'DEPOSIT' | 'REFUND';

export const PAYMENT_KIND_LABELS: Readonly<Record<PaymentKind, string>> = {
  PAYMENT: 'Encaissement',
  DEPOSIT: 'Acompte',
  REFUND: 'Remboursement',
};

export type SettlementStatus =
  'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUNDED' | 'PARTIALLY_REFUNDED';

export const SETTLEMENT_LABELS: Readonly<Record<SettlementStatus, string>> = {
  UNPAID: 'À payer',
  PARTIALLY_PAID: 'Payé en partie',
  PAID: 'Payé',
  REFUNDED: 'Remboursé',
  PARTIALLY_REFUNDED: 'Remboursé en partie',
};

export interface PaymentDto {
  id: string;
  number: string;
  kind: PaymentKind;
  status: 'VALID' | 'VOIDED';
  amount: number;
  method: { id: string; label: string; type: PaymentMethodType };
  externalReference: string | null;
  /** ISO. */
  paidAt: string;
  sale: { id: string; number: string } | null;
  appointment: { id: string; number: string } | null;
  order: { id: string; number: string } | null;
  customerName: string | null;
  receivedBy: string;
  /** Motif d'annulation ou de remboursement. */
  reason: string | null;
  /** Numéro du paiement remboursé (remboursements uniquement). */
  refundOf: string | null;
  /** Reste remboursable (encaissements et acomptes valides), 0 sinon. */
  refundable: number;
}

export interface SaleLineDto {
  type: 'SERVICE' | 'PRODUCT';
  label: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface SaleDto {
  id: string;
  number: string;
  status: 'DRAFT' | 'FINALIZED' | 'VOIDED';
  settlementStatus: SettlementStatus;
  customerName: string | null;
  appointment: { id: string; number: string } | null;
  items: SaleLineDto[];
  subtotal: number;
  discountTotal: number;
  total: number;
  /** Net encaissé (encaissements et acomptes - remboursements). */
  amountPaid: number;
  /** Reste à payer (0 pour un ticket annulé). */
  remaining: number;
  note: string | null;
  /** ISO. */
  createdAt: string;
  createdBy: string;
  voidReason: string | null;
}

/** Totaux d'argent réellement reçu ou rendu, paiements annulés exclus. */
export interface CashTotals {
  /** Encaissements et acomptes. */
  received: number;
  refunded: number;
  net: number;
  byMethod: { label: string; type: PaymentMethodType; net: number }[];
}

export interface CashDayDto {
  /** AAAA-MM-JJ, fuseau du salon. */
  date: string;
  today: string;
  sales: SaleDto[];
  payments: PaymentDto[];
  totals: CashTotals;
  /** Espèces nettes du jour (moyens de type « Espèces ») : reçues − rendues, hors fond de caisse. */
  cashNet: number;
  /** Clôture de la journée, ou `null` si elle est encore ouverte. */
  closure: CashClosureDto | null;
}

/**
 * Clôture d'une journée. Les montants ne sont visibles par la réception que pour le jour même
 * (`null` sinon) ; la direction voit tout l'historique.
 */
export interface CashClosureDto {
  date: string;
  closedAt: string;
  closedBy: string;
  openingFloat: number | null;
  expectedCash: number | null;
  countedCash: number | null;
  difference: number | null;
  note: string | null;
}

/** Résumé d'argent lié à un rendez-vous (acomptes, ticket). */
export interface AppointmentMoneyDto {
  /** Acomptes valides, remboursements déduits. */
  depositPaid: number;
  sale: { id: string; number: string; settlementStatus: SettlementStatus } | null;
}
