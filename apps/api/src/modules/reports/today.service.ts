import { Injectable } from '@nestjs/common';
import type { TodayDto } from '@caprice/types';
import { salonClock, salonDayBounds } from '@caprice/validation';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Statuts d'une cliente accueillie au salon (arrivée enregistrée). */
const RECEIVED = ['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'] as const;

@Injectable()
export class TodayService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Activité du jour, dans le fuseau du salon. Tout est compté à partir des enregistrements :
   * aucun chiffre n'est estimé.
   */
  async today(withOrders: boolean): Promise<TodayDto> {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    const timeZone = settings?.timezone ?? 'Africa/Abidjan';
    const date = salonClock(new Date(), timeZone).date;
    const { start, end } = salonDayBounds(date, timeZone);
    const inDay = { startAt: { gte: start, lt: end } };

    const [rows, received, pendingRequests, pendingOrders] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { ...inDay, status: { notIn: ['REQUESTED', 'CANCELLED'] } },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, phoneE164: true } },
          employee: { select: { displayName: true } },
          items: { orderBy: { position: 'asc' }, select: { serviceNameSnapshot: true } },
        },
        orderBy: [{ startAt: 'asc' }, { number: 'asc' }],
        take: 200,
      }),
      this.prisma.appointment.findMany({
        where: { ...inDay, status: { in: [...RECEIVED] } },
        distinct: ['customerId'],
        select: { customerId: true },
      }),
      this.prisma.appointment.count({ where: { status: 'REQUESTED' } }),
      withOrders ? this.prisma.order.count({ where: { status: 'PENDING' } }) : null,
    ]);

    return {
      date,
      timeZone,
      counts: {
        appointments: rows.length,
        customersReceived: received.length,
        pendingRequests,
        pendingOrders,
      },
      appointments: rows.map((row) => ({
        id: row.id,
        reference: row.number,
        startAt: row.startAt?.toISOString() ?? null,
        endAt: row.endAt?.toISOString() ?? null,
        status: row.status,
        customer: row.customer,
        subject:
          row.items.map((i) => i.serviceNameSnapshot).join(', ') ||
          row.requestedLabel ||
          'À préciser',
        employee: row.employee?.displayName ?? null,
      })),
    };
  }
}
