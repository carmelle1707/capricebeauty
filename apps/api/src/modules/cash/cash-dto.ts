import type { CashTotals, PaymentDto, PaymentMethodType, SaleDto } from '@caprice/types';
import type { Prisma } from '../../generated/prisma/client.js';

/** Ticket ayant fait l'objet d'un remboursement : plus rien n'y est encaissé. */
export const isRefunded = (status: string) =>
  status === 'REFUNDED' || status === 'PARTIALLY_REFUNDED';

const customerName = (c: { firstName: string; lastName: string | null } | null) =>
  c ? [c.firstName, c.lastName].filter(Boolean).join(' ') : null;

export const PAYMENT_INCLUDE = {
  method: { select: { id: true, label: true, type: true } },
  sale: { select: { id: true, number: true } },
  appointment: { select: { id: true, number: true } },
  order: { select: { id: true, number: true } },
  customer: { select: { firstName: true, lastName: true } },
  receivedBy: { select: { displayName: true } },
  refundOf: { select: { number: true } },
  refunds: { where: { status: 'VALID' }, select: { amount: true } },
} satisfies Prisma.PaymentInclude;

type PaymentRow = Prisma.PaymentGetPayload<{ include: typeof PAYMENT_INCLUDE }>;

export function toPaymentDto(row: PaymentRow): PaymentDto {
  const refunded = row.refunds.reduce((sum, r) => sum + r.amount, 0);
  return {
    id: row.id,
    number: row.number,
    kind: row.kind,
    status: row.status,
    amount: row.amount,
    method: row.method,
    externalReference: row.externalReference,
    paidAt: row.paidAt.toISOString(),
    sale: row.sale,
    appointment: row.appointment,
    order: row.order,
    customerName: customerName(row.customer),
    receivedBy: row.receivedBy.displayName,
    reason: row.voidReason ?? (row.kind === 'REFUND' ? row.note : null),
    refundOf: row.refundOf?.number ?? null,
    refundable: row.status === 'VALID' && row.kind !== 'REFUND' ? row.amount - refunded : 0,
  };
}

export const SALE_INCLUDE = {
  customer: { select: { firstName: true, lastName: true } },
  appointment: { select: { id: true, number: true } },
  createdBy: { select: { displayName: true } },
  items: {
    orderBy: { id: 'asc' },
    select: { type: true, label: true, quantity: true, unitPrice: true, total: true },
  },
} satisfies Prisma.SaleInclude;

type SaleRow = Prisma.SaleGetPayload<{ include: typeof SALE_INCLUDE }>;

export function toSaleDto(row: SaleRow): SaleDto {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    settlementStatus: row.settlementStatus,
    customerName: customerName(row.customer),
    appointment: row.appointment,
    items: row.items,
    subtotal: row.subtotal,
    discountTotal: row.discountTotal,
    total: row.total,
    amountPaid: row.amountPaid,
    // Un remboursement rend de l'argent à la cliente : il ne crée pas de reste à payer.
    remaining:
      row.status === 'VOIDED' || isRefunded(row.settlementStatus)
        ? 0
        : Math.max(0, row.total - row.amountPaid),
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    createdBy: row.createdBy.displayName,
    voidReason: row.voidReason,
  };
}

/** Argent reçu et rendu (paiements valides uniquement), au total et par moyen de paiement. */
export function totalsOf(
  payments: {
    kind: string;
    status: string;
    amount: number;
    method: { id: string; label: string; type: PaymentMethodType };
  }[],
): CashTotals {
  let received = 0;
  let refunded = 0;
  const byMethod = new Map<string, { label: string; type: PaymentMethodType; net: number }>();
  for (const p of payments) {
    if (p.status !== 'VALID') continue;
    const signed = p.kind === 'REFUND' ? -p.amount : p.amount;
    if (signed < 0) refunded += p.amount;
    else received += p.amount;
    const entry = byMethod.get(p.method.id) ?? {
      label: p.method.label,
      type: p.method.type,
      net: 0,
    };
    entry.net += signed;
    byMethod.set(p.method.id, entry);
  }
  return {
    received,
    refunded,
    net: received - refunded,
    byMethod: [...byMethod.values()].sort((a, b) => b.net - a.net),
  };
}

export const fcfa = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} FCFA`;
