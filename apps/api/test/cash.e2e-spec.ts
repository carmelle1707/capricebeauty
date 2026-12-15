import type { INestApplication } from '@nestjs/common';
import type {
  CashDayDto,
  DayAppointmentsDto,
  OverviewDto,
  PaymentDto,
  PaymentMethodDto,
  PublicSettingsDto,
  SaleDto,
} from '@caprice/types';
import { salonClock } from '@caprice/validation';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import {
  createAdminDb,
  createTestApp,
  createUser,
  loggedIn,
  resetDb,
  TestClient,
} from './helpers.js';

interface ErrorBody {
  error: { code: string; details?: { path: string }[] };
}

describe('Caisse (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;
  let owner: TestClient;
  let reception: TestClient;
  let cash: PaymentMethodDto;
  let momo: PaymentMethodDto;
  const today = salonClock(new Date(), 'Africa/Abidjan').date;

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
    owner = await loggedIn(app, (await createUser(db, 'OWNER')).email);
    reception = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
    cash = (await owner.post('/payment-methods', { label: 'Espèces', type: 'CASH' }).expect(201))
      .body as PaymentMethodDto;
    momo = (
      await owner
        .post('/payment-methods', { label: 'Mobile money', type: 'MOBILE_MONEY' })
        .expect(201)
    ).body as PaymentMethodDto;
  });

  /** Rendez-vous du jour avec une prestation du catalogue, cliente arrivée. */
  async function visit() {
    const category = await db.serviceCategory.findFirstOrThrow({ where: { slug: 'tresses-afro' } });
    const service = await db.service.create({
      data: {
        categoryId: category.id,
        name: 'Nattes collées',
        slug: `nattes-${Date.now()}`,
        price: 20_000,
        durationMinutes: 120,
      },
    });
    const customer = await db.customer.create({
      data: { firstName: 'Awa', phoneE164: '+2250700000051' },
    });
    const appointment = await db.appointment.create({
      data: {
        number: 'RDV-2026-08001',
        customerId: customer.id,
        status: 'CHECKED_IN',
        channel: 'PHONE',
        startAt: new Date(`${today}T10:00:00.000Z`),
        endAt: new Date(`${today}T12:00:00.000Z`),
        items: {
          create: [
            { serviceId: service.id, serviceNameSnapshot: service.name, durationMinutes: 120 },
          ],
        },
      },
    });
    const productCategory = await db.productCategory.create({
      data: { name: 'Soins', slug: 'soins-caisse' },
    });
    const product = await db.product.create({
      data: {
        categoryId: productCategory.id,
        name: 'Huile de soin',
        slug: 'huile-caisse',
        price: 3_000,
        stockQuantity: 5,
      },
    });
    return { service, customer, appointment, product };
  }

  it('moyens de paiement : saisis par la direction seulement', async () => {
    await reception.post('/payment-methods', { label: 'Carte', type: 'CARD' }).expect(403);
    const list = (await reception.get('/payment-methods').expect(200)).body as PaymentMethodDto[];
    expect(list.map((m) => m.label)).toEqual(['Espèces', 'Mobile money']);
    await owner
      .put(`/payment-methods/${momo.id}`, {
        label: 'Mobile money',
        type: 'MOBILE_MONEY',
        isActive: false,
      })
      .expect(200);
    const sale = await reception.post('/sales', {
      items: [{ type: 'SERVICE', serviceId: (await visit()).service.id, unitPrice: 5_000 }],
      payment: { methodId: momo.id, amount: 5_000 },
    });
    expect(sale.status).toBe(400);
    expect((sale.body as ErrorBody).error.details?.[0]?.path).toBe('payment.methodId');
  });

  it('site public : noms des moyens actifs seulement, sans identifiant', async () => {
    await owner
      .put(`/payment-methods/${momo.id}`, {
        label: 'Mobile money',
        type: 'MOBILE_MONEY',
        isActive: false,
      })
      .expect(200);
    const pub = (await new TestClient(app).get('/public/settings').expect(200))
      .body as PublicSettingsDto;
    expect(pub.paymentMethods).toEqual([{ label: 'Espèces', type: 'CASH' }]);
  });

  it('acompte, ticket du rendez-vous, paiement partiel puis solde', async () => {
    const { service, appointment, product } = await visit();

    const deposit = await reception
      .post('/payments', {
        kind: 'DEPOSIT',
        appointmentId: appointment.id,
        methodId: momo.id,
        amount: 5_000,
        externalReference: 'MP-123',
      })
      .expect(201);
    expect((deposit.body as PaymentDto).number).toMatch(/^PAY-\d{4}-00001$/);
    const day = (await reception.get(`/appointments?date=${today}`).expect(200))
      .body as DayAppointmentsDto;
    expect(day.appointments[0]).toMatchObject({ depositPaid: 5_000, sale: null });

    // Remise de la réception : refusée sans règle de caisse, puis limitée au pourcentage permis.
    const ticket = (discount: number) => ({
      appointmentId: appointment.id,
      items: [
        { type: 'SERVICE', serviceId: service.id, unitPrice: 20_000 },
        { type: 'PRODUCT', productId: product.id, quantity: 2 },
      ],
      discount,
    });
    const refused = await reception.post('/sales', ticket(1_000));
    expect((refused.body as ErrorBody).error.details?.[0]?.path).toBe('discount');
    await db.salonSettings.update({
      where: { id: 1 },
      data: { receptionistMaxDiscountPercent: 5 },
    });
    await reception.post('/sales', ticket(1_301)).expect(400); // 5 % de 26 000 = 1 300

    // Remise 1 000 : 20 000 + 2 × 3 000 - 1 000 = 25 000 ; acompte 5 000 rattaché.
    const created = await reception
      .post('/sales', {
        appointmentId: appointment.id,
        items: [
          { type: 'SERVICE', serviceId: service.id, unitPrice: 20_000 },
          { type: 'PRODUCT', productId: product.id, quantity: 2 },
        ],
        discount: 1_000,
        payment: { methodId: cash.id, amount: 15_000 },
      })
      .expect(201);
    const sale = created.body as SaleDto;
    expect(sale).toMatchObject({
      number: expect.stringMatching(/^VTE-\d{4}-00001$/) as unknown,
      subtotal: 26_000,
      total: 25_000,
      amountPaid: 20_000,
      remaining: 5_000,
      settlementStatus: 'PARTIALLY_PAID',
      customerName: 'Awa',
    });
    expect(await db.product.findUniqueOrThrow({ where: { id: product.id } })).toMatchObject({
      stockQuantity: 3,
    });
    expect(
      await db.stockMovement.count({ where: { saleId: sale.id, type: 'SALE', quantity: -2 } }),
    ).toBe(1);

    // Un seul ticket par rendez-vous ; pas plus que le reste à payer.
    await reception
      .post('/sales', {
        appointmentId: appointment.id,
        items: [{ type: 'SERVICE', serviceId: service.id, unitPrice: 1 }],
      })
      .expect(409);
    const over = await reception.post('/payments', {
      kind: 'PAYMENT',
      saleId: sale.id,
      methodId: cash.id,
      amount: 6_000,
    });
    expect(over.status).toBe(400);
    await reception
      .post('/payments', { kind: 'PAYMENT', saleId: sale.id, methodId: cash.id, amount: 5_000 })
      .expect(201);
    const after = (await reception.get(`/appointments?date=${today}`).expect(200))
      .body as DayAppointmentsDto;
    expect(after.appointments[0]?.sale).toMatchObject({
      number: sale.number,
      settlementStatus: 'PAID',
    });

    const cashDay = (await reception.get('/cash/day').expect(200)).body as CashDayDto;
    expect(cashDay.totals).toMatchObject({ received: 25_000, refunded: 0, net: 25_000 });
    expect(cashDay.totals.byMethod).toEqual([
      { label: 'Espèces', type: 'CASH', net: 20_000 },
      { label: 'Mobile money', type: 'MOBILE_MONEY', net: 5_000 },
    ]);
    expect(await db.auditLog.count({ where: { action: 'sale.created' } })).toBe(1);
  });

  it('remboursement : direction seulement, jamais plus que le payé', async () => {
    const { service } = await visit();
    const sale = (
      await reception
        .post('/sales', {
          items: [{ type: 'SERVICE', serviceId: service.id, unitPrice: 10_000 }],
          payment: { methodId: cash.id, amount: 10_000 },
        })
        .expect(201)
    ).body as SaleDto;
    const day = (await owner.get('/cash/day').expect(200)).body as CashDayDto;
    const paymentId = day.payments[0]!.id;

    await reception
      .post(`/payments/${paymentId}/refunds`, { amount: 1_000, methodId: cash.id, reason: 'Geste' })
      .expect(403);
    await owner
      .post(`/payments/${paymentId}/refunds`, { amount: 2_000, methodId: cash.id, reason: '' })
      .expect(400);
    const refund = (
      await owner
        .post(`/payments/${paymentId}/refunds`, {
          amount: 2_000,
          methodId: cash.id,
          reason: 'Retouche non faite',
        })
        .expect(201)
    ).body as PaymentDto;
    expect(refund).toMatchObject({
      kind: 'REFUND',
      refundOf: day.payments[0]!.number,
      reason: 'Retouche non faite',
    });
    const tooMuch = await owner.post(`/payments/${paymentId}/refunds`, {
      amount: 8_001,
      methodId: cash.id,
      reason: 'Trop',
    });
    expect(tooMuch.status).toBe(422);
    expect((tooMuch.body as ErrorBody).error.code).toBe('REFUND_EXCEEDS_PAID');

    const totals = ((await owner.get('/cash/day').expect(200)).body as CashDayDto).totals;
    expect(totals).toMatchObject({ received: 10_000, refunded: 2_000, net: 8_000 });
    const refreshed = ((await owner.get('/cash/day').expect(200)).body as CashDayDto).sales[0];
    expect(refreshed).toMatchObject({
      id: sale.id,
      amountPaid: 8_000,
      settlementStatus: 'PARTIALLY_REFUNDED',
      remaining: 0, // l'argent rendu n'est pas une dette de la cliente
    });
    const afterRefund = await reception.post('/payments', {
      kind: 'PAYMENT',
      saleId: sale.id,
      methodId: cash.id,
      amount: 1_000,
    });
    expect((afterRefund.body as ErrorBody).error.code).toBe('SALE_REFUNDED');

    // Un paiement remboursé ne s'annule pas tant que le remboursement existe.
    const blocked = await reception.post(`/payments/${paymentId}/void`, {
      reason: 'Erreur de saisie',
    });
    expect((blocked.body as ErrorBody).error.code).toBe('HAS_REFUNDS');

    const overview = (await owner.get('/reports/overview?days=7').expect(200)).body as OverviewDto;
    expect(overview.revenue).toMatchObject({ received: 10_000, refunded: 2_000, net: 8_000 });
    expect(overview.perDay.at(-1)).toMatchObject({ date: today, collected: 8_000 });
  });

  it('annulations : motif, jour même, ticket sans argent retenu, stock rendu', async () => {
    const { service, appointment, product } = await visit();
    const sale = (
      await reception
        .post('/sales', {
          appointmentId: appointment.id,
          items: [
            { type: 'SERVICE', serviceId: service.id, unitPrice: 20_000 },
            { type: 'PRODUCT', productId: product.id, quantity: 1 },
          ],
          payment: { methodId: cash.id, amount: 23_000 },
        })
        .expect(201)
    ).body as SaleDto;

    const blocked = await reception.post(`/sales/${sale.id}/void`, { reason: 'Erreur de ticket' });
    expect((blocked.body as ErrorBody).error.code).toBe('SALE_HAS_PAYMENTS');

    const paymentId = ((await reception.get('/cash/day').expect(200)).body as CashDayDto)
      .payments[0]!.id;
    await reception.post(`/payments/${paymentId}/void`, {}).expect(400);
    // Une autre réceptionniste ne peut pas annuler la saisie d'une collègue.
    const colleague = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
    await colleague.post(`/payments/${paymentId}/void`, { reason: 'Erreur de saisie' }).expect(403);
    await reception.post(`/payments/${paymentId}/void`, { reason: 'Erreur de saisie' }).expect(201);
    const voided = (
      await reception.post(`/sales/${sale.id}/void`, { reason: 'Erreur de ticket' }).expect(201)
    ).body as SaleDto;
    expect(voided).toMatchObject({
      status: 'VOIDED',
      remaining: 0,
      voidReason: 'Erreur de ticket',
    });
    expect(await db.product.findUniqueOrThrow({ where: { id: product.id } })).toMatchObject({
      stockQuantity: 5,
    });

    // Le rendez-vous peut recevoir un nouveau ticket.
    await reception
      .post('/sales', {
        appointmentId: appointment.id,
        items: [{ type: 'SERVICE', serviceId: service.id, unitPrice: 18_000 }],
      })
      .expect(201);

    // Un paiement d'un jour passé ne s'annule pas : il se rembourse.
    const old = await db.payment.create({
      data: {
        number: 'PAY-2026-09999',
        kind: 'DEPOSIT',
        amount: 1_000,
        methodId: cash.id,
        appointmentId: appointment.id,
        paidAt: new Date(Date.now() - 2 * 86_400_000),
        receivedById: (await db.user.findFirstOrThrow({ where: { role: 'RECEPTIONIST' } })).id,
      },
    });
    const past = await reception.post(`/payments/${old.id}/void`, { reason: 'Erreur' });
    expect((past.body as ErrorBody).error.code).toBe('PAST_DAY');
    expect(
      await db.auditLog.count({ where: { action: 'sale.voided', reason: 'Erreur de ticket' } }),
    ).toBe(1);
  });

  it('la caisse est fermée à l’administration technique', async () => {
    const admin = await loggedIn(app, (await createUser(db, 'SUPER_ADMIN')).email);
    await admin.get('/cash/day').expect(403);
    await admin.get('/payment-methods').expect(403);
  });
  it('clôture : attendu en espèces, écart expliqué, journée figée', async () => {
    const { service } = await visit();
    const sale = (
      await reception
        .post('/sales', {
          items: [{ type: 'SERVICE', serviceId: service.id, unitPrice: 12_000 }],
          payment: { methodId: cash.id, amount: 10_000 },
        })
        .expect(201)
    ).body as SaleDto;
    await reception
      .post('/payments', { kind: 'PAYMENT', saleId: sale.id, methodId: momo.id, amount: 2_000 })
      .expect(201);
    const cashPayment = (
      (await owner.get('/cash/day').expect(200)).body as CashDayDto
    ).payments.find((p) => p.method.id === cash.id)!;
    await owner
      .post(`/payments/${cashPayment.id}/refunds`, {
        amount: 1_000,
        methodId: cash.id,
        reason: 'Geste commercial',
      })
      .expect(201);

    const before = (await reception.get('/cash/day').expect(200)).body as CashDayDto;
    expect(before).toMatchObject({ cashNet: 9_000, closure: null });

    // Fond 5 000 + 10 000 reçus − 1 000 rendus = 14 000 attendus ; 13 500 comptés.
    const unexplained = await reception.post('/cash-closures', {
      date: today,
      openingFloat: 5_000,
      countedCash: 13_500,
    });
    expect(unexplained.status).toBe(400);
    expect((unexplained.body as ErrorBody).error.details?.[0]?.path).toBe('note');
    // La réception ne clôture que le jour même ; personne ne clôture un jour à venir.
    await reception.post('/cash-closures', { date: '2020-01-02', countedCash: 0 }).expect(403);
    await owner.post('/cash-closures', { date: '2999-01-01', countedCash: 0 }).expect(400);

    const closed = (
      await reception
        .post('/cash-closures', {
          date: today,
          openingFloat: 5_000,
          countedCash: 13_500,
          note: 'Monnaie rendue en trop',
        })
        .expect(201)
    ).body as CashDayDto;
    expect(closed.closure).toMatchObject({
      date: today,
      openingFloat: 5_000,
      expectedCash: 14_000,
      countedCash: 13_500,
      difference: -500,
      note: 'Monnaie rendue en trop',
    });
    await owner
      .post('/cash-closures', { date: today, countedCash: 13_500, note: 'Bis' })
      .expect(409);

    // Journée figée : ni encaissement, ni remboursement, ni annulation, ni nouveau ticket.
    const codes = await Promise.all([
      reception.post('/payments', {
        kind: 'PAYMENT',
        saleId: sale.id,
        methodId: cash.id,
        amount: 1,
      }),
      owner.post(`/payments/${cashPayment.id}/refunds`, {
        amount: 500,
        methodId: cash.id,
        reason: 'Après clôture',
      }),
      owner.post(`/payments/${cashPayment.id}/void`, { reason: 'Après clôture' }),
      reception.post('/sales', {
        items: [{ type: 'SERVICE', serviceId: service.id, unitPrice: 1_000 }],
      }),
    ]);
    expect(codes.map((r) => (r.body as ErrorBody).error.code)).toEqual([
      'DAY_CLOSED',
      'DAY_CLOSED',
      'DAY_CLOSED',
      'DAY_CLOSED',
    ]);

    // La clôture est tracée dans le journal d'audit.
    expect(await db.auditLog.count({ where: { action: 'cash.closed' } })).toBe(1);
  });
});
