import { Injectable } from '@nestjs/common';
import type { OverviewDto } from '@caprice/types';
import { addDays, salonClock, salonDayBounds } from '@caprice/validation';
import { PrismaService } from '../../prisma/prisma.service.js';
import { totalsOf } from '../cash/cash-dto.js';

export const OVERVIEW_PERIODS = [7, 30, 90] as const;

@Injectable()
export class OverviewService {
  constructor(private readonly prisma: PrismaService) {}

  /** Activité des `days` derniers jours (aujourd'hui compris), dans le fuseau du salon. */
  async overview(days: number): Promise<OverviewDto> {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    const timeZone = settings?.timezone ?? 'Africa/Abidjan';
    const to = salonClock(new Date(), timeZone).date;
    const from = addDays(to, -(days - 1));
    const start = salonDayBounds(from, timeZone).start;
    const end = salonDayBounds(to, timeZone).end;
    const inPeriod = { gte: start, lt: end };

    const [planned, newCustomers, bookingRequests, orders, products, payments] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { startAt: inPeriod, status: { not: 'REQUESTED' } },
        select: {
          status: true,
          startAt: true,
          customerId: true,
          requestedLabel: true,
          items: { select: { serviceNameSnapshot: true } },
        },
      }),
      this.prisma.customer.count({ where: { createdAt: inPeriod, mergedIntoId: null } }),
      this.prisma.appointment.count({ where: { createdAt: inPeriod, channel: 'WEBSITE' } }),
      this.prisma.order.aggregate({
        where: { createdAt: inPeriod, status: { not: 'CANCELLED' } },
        _count: { _all: true },
        _sum: { total: true },
      }),
      this.prisma.product.findMany({
        where: { isActive: true, trackStock: true },
        select: { id: true, name: true, stockQuantity: true, lowStockThreshold: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.payment.findMany({
        where: { paidAt: inPeriod, status: 'VALID' },
        select: {
          kind: true,
          status: true,
          amount: true,
          paidAt: true,
          method: { select: { id: true, label: true, type: true } },
        },
      }),
    ]);

    const perDay = new Map<string, number>();
    const collectedPerDay = new Map<string, number>();
    for (let d = from; d <= to; d = addDays(d, 1)) {
      perDay.set(d, 0);
      collectedPerDay.set(d, 0);
    }
    for (const p of payments) {
      const day = salonClock(p.paidAt, timeZone).date;
      const signed = p.kind === 'REFUND' ? -p.amount : p.amount;
      collectedPerDay.set(day, (collectedPerDay.get(day) ?? 0) + signed);
    }
    const received = new Set<string>();
    const services = new Map<string, number>();
    const counts = { completed: 0, cancelled: 0, noShow: 0, scheduled: planned.length };

    for (const a of planned) {
      if (a.status === 'CANCELLED') counts.cancelled += 1;
      if (a.status === 'NO_SHOW') counts.noShow += 1;
      if (['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'].includes(a.status)) received.add(a.customerId);
      if (a.status !== 'COMPLETED' || !a.startAt) continue;
      counts.completed += 1;
      const day = salonClock(a.startAt, timeZone).date;
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
      const labels = a.items.length
        ? a.items.map((i) => i.serviceNameSnapshot)
        : [a.requestedLabel ?? 'À préciser'];
      for (const label of labels) services.set(label, (services.get(label) ?? 0) + 1);
    }

    return {
      from,
      to,
      days,
      appointments: counts,
      customersReceived: received.size,
      newCustomers,
      bookingRequests,
      orders: { count: orders._count._all, amount: orders._sum.total ?? 0 },
      revenue: totalsOf(payments),
      perDay: [...perDay].map(([date, completed]) => ({
        date,
        completed,
        collected: collectedPerDay.get(date) ?? 0,
      })),
      topServices: [...services]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'))
        .slice(0, 5),
      lowStock: products
        .filter((p) => p.stockQuantity <= p.lowStockThreshold)
        .slice(0, 10)
        .map((p) => ({
          id: p.id,
          name: p.name,
          stock: p.stockQuantity,
          threshold: p.lowStockThreshold,
        })),
    };
  }
}
