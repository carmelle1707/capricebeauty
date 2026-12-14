import type { TodayAppointmentDto } from '@caprice/types';
import type { Prisma } from '../../generated/prisma/client.js';

/** Relations nécessaires à l'affichage d'un rendez-vous dans les espaces de gestion. */
export const APPOINTMENT_INCLUDE = {
  customer: { select: { id: true, firstName: true, lastName: true, phoneE164: true } },
  employee: { select: { id: true, displayName: true, color: true } },
  items: {
    orderBy: { position: 'asc' },
    select: { serviceId: true, serviceNameSnapshot: true, priceSnapshot: true },
  },
  sale: { select: { id: true, number: true, settlementStatus: true, status: true } },
  payments: {
    where: { status: 'VALID', kind: { in: ['DEPOSIT', 'REFUND'] } },
    select: { kind: true, amount: true, refundOf: { select: { kind: true } } },
  },
} satisfies Prisma.AppointmentInclude;

type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof APPOINTMENT_INCLUDE }>;

export function toAppointmentDto(row: AppointmentRow): TodayAppointmentDto {
  // Acomptes valides, moins ce qui en a été remboursé.
  const depositPaid = row.payments.reduce((sum, p) => {
    if (p.kind === 'DEPOSIT') return sum + p.amount;
    return p.refundOf?.kind === 'DEPOSIT' ? sum - p.amount : sum;
  }, 0);
  return {
    id: row.id,
    reference: row.number,
    startAt: row.startAt?.toISOString() ?? null,
    endAt: row.endAt?.toISOString() ?? null,
    status: row.status,
    customer: row.customer,
    subject:
      row.items.map((i) => i.serviceNameSnapshot).join(', ') || row.requestedLabel || 'À préciser',
    employee: row.employee?.displayName ?? null,
    employeeId: row.employee?.id ?? null,
    employeeColor: row.employee?.color ?? null,
    services: row.items.map((i) => ({
      id: i.serviceId,
      name: i.serviceNameSnapshot,
      price: i.priceSnapshot,
    })),
    depositPaid,
    sale:
      row.sale && row.sale.status !== 'VOIDED'
        ? { id: row.sale.id, number: row.sale.number, settlementStatus: row.sale.settlementStatus }
        : null,
  };
}
