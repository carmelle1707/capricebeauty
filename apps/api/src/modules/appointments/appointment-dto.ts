import type { TodayAppointmentDto } from '@caprice/types';
import type { Prisma } from '../../generated/prisma/client.js';

/** Relations nécessaires à l'affichage d'un rendez-vous dans les espaces de gestion. */
export const APPOINTMENT_INCLUDE = {
  customer: { select: { id: true, firstName: true, lastName: true, phoneE164: true } },
  employee: { select: { displayName: true } },
  items: { orderBy: { position: 'asc' }, select: { serviceNameSnapshot: true } },
} satisfies Prisma.AppointmentInclude;

type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof APPOINTMENT_INCLUDE }>;

export function toAppointmentDto(row: AppointmentRow): TodayAppointmentDto {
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
  };
}
