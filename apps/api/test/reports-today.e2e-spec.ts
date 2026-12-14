import type { INestApplication } from '@nestjs/common';
import type { OverviewDto, TodayDto } from '@caprice/types';
import { salonClock, salonDayBounds } from '@caprice/validation';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { createAdminDb, createTestApp, createUser, loggedIn, resetDb } from './helpers.js';

describe('Activité du jour (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;

  beforeAll(async () => {
    db = createAdminDb();
    app = await createTestApp();
  });

  afterAll(async () => {
    await app?.close();
    await db?.$disconnect();
  });

  beforeEach(async () => {
    await resetDb(db);
  });

  let seq = 0;
  async function appointment(
    customerId: string,
    status: 'REQUESTED' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED',
    startAt: Date | null,
  ) {
    seq += 1;
    return db.appointment.create({
      data: {
        number: `RDV-TEST-${String(seq).padStart(5, '0')}`,
        customerId,
        status,
        channel: 'PHONE',
        startAt,
        endAt: startAt ? new Date(startAt.getTime() + 60 * 60_000) : null,
        requestedLabel: 'Tresses afro',
      },
    });
  }

  it('compte uniquement les enregistrements du jour, dans le fuseau du salon', async () => {
    const today = salonClock(new Date(), 'Africa/Abidjan').date;
    const { start } = salonDayBounds(today, 'Africa/Abidjan');
    const at = (hours: number) => new Date(start.getTime() + hours * 3_600_000);

    const awa = await db.customer.create({
      data: { firstName: 'Awa', phoneE164: '+2250700000001' },
    });
    const fatou = await db.customer.create({
      data: { firstName: 'Fatou', phoneE164: '+2250700000002' },
    });

    await appointment(awa.id, 'CHECKED_IN', at(9));
    await appointment(awa.id, 'COMPLETED', at(11)); // même cliente : comptée une fois
    await appointment(fatou.id, 'CONFIRMED', at(15));
    await appointment(fatou.id, 'CANCELLED', at(16)); // annulé : ni listé ni compté
    await appointment(fatou.id, 'CONFIRMED', at(30)); // demain
    await appointment(fatou.id, 'REQUESTED', null); // demande à rappeler

    const reception = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
    const res = await reception.get('/reports/today').expect(200);
    const body = res.body as TodayDto;

    expect(body.date).toBe(today);
    expect(body.counts).toEqual({
      appointments: 3,
      customersReceived: 1,
      pendingRequests: 1,
      pendingOrders: 0,
      collected: 0,
    });
    expect(body.appointments.map((a) => a.status)).toEqual([
      'CHECKED_IN',
      'COMPLETED',
      'CONFIRMED',
    ]);
    expect(body.appointments[2]).toMatchObject({
      subject: 'Tresses afro',
      customer: { firstName: 'Fatou' },
      employee: null,
    });
  });

  it('synthèse de la patronne : terminés par jour, prestations, stock bas', async () => {
    const today = salonClock(new Date(), 'Africa/Abidjan').date;
    const { start } = salonDayBounds(today, 'Africa/Abidjan');
    const at = (hours: number) => new Date(start.getTime() + hours * 3_600_000);
    const awa = await db.customer.create({
      data: { firstName: 'Awa', phoneE164: '+2250700000011' },
    });

    await appointment(awa.id, 'COMPLETED', at(9));
    await appointment(awa.id, 'COMPLETED', at(-24 + 10)); // hier
    await appointment(awa.id, 'CANCELLED', at(12));
    await appointment(awa.id, 'COMPLETED', at(-24 * 10)); // hors des 7 jours
    const category = await db.productCategory.create({
      data: { name: 'Soins', slug: 'soins-test' },
    });
    await db.product.create({
      data: {
        categoryId: category.id,
        name: 'Huile de soin',
        slug: 'huile-de-soin',
        price: 5000,
        stockQuantity: 1,
        lowStockThreshold: 2,
      },
    });

    const owner = await loggedIn(app, (await createUser(db, 'OWNER')).email);
    const body = (await owner.get('/reports/overview?days=7').expect(200)).body as OverviewDto;
    expect(body.to).toBe(today);
    expect(body.perDay).toHaveLength(7);
    expect(body.appointments).toMatchObject({ completed: 2, cancelled: 1 });
    expect(body.perDay.at(-1)).toEqual({ date: today, completed: 1, collected: 0 });
    expect(body.topServices).toEqual([{ label: 'Tresses afro', count: 2 }]);
    expect(body.lowStock).toMatchObject([{ name: 'Huile de soin', stock: 1, threshold: 2 }]);

    const reception = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
    await reception.get('/reports/overview').expect(403);
  });

  it('est réservé aux comptes qui gèrent les rendez-vous', async () => {
    const admin = await loggedIn(app, (await createUser(db, 'SUPER_ADMIN')).email);
    await admin.get('/reports/today').expect(403);

    const owner = await loggedIn(app, (await createUser(db, 'OWNER')).email);
    await owner.get('/reports/today').expect(200);
  });
});
