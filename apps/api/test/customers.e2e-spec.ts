import type { INestApplication } from '@nestjs/common';
import type {
  CustomerCandidateDto,
  CustomerDetailDto,
  CustomerListDto,
  PaymentMethodDto,
} from '@caprice/types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import {
  createAdminDb,
  createTestApp,
  createUser,
  loggedIn,
  resetDb,
  type TestClient,
} from './helpers.js';

interface ErrorBody {
  error: { code: string; details?: { path: string; message: string }[] };
}

describe('Fiches clientes (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;
  let owner: TestClient;
  let reception: TestClient;
  let admin: TestClient;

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
    admin = await loggedIn(app, (await createUser(db, 'SUPER_ADMIN')).email);
  });

  const create = async (client: TestClient, body: object) =>
    (await client.post('/customers', body).expect(201)).body as CustomerDetailDto;

  it('un numéro, une fiche : les écritures du même numéro sont reconnues', async () => {
    const awa = await create(reception, {
      firstName: 'Awa',
      lastName: 'Koné',
      phone: '07 07 07 07 07',
      email: 'Awa@Mail.ci',
    });
    expect(awa).toMatchObject({
      phoneE164: '+2250707070707',
      email: 'awa@mail.ci',
      source: 'OTHER',
      visits: 0,
    });

    for (const phone of ['+225 0707070707', '2250707070707']) {
      const res = await owner.post('/customers', { firstName: 'Awa', phone });
      expect(res.status).toBe(409);
      const body = res.body as ErrorBody;
      expect(body.error.code).toBe('CUSTOMER_DUPLICATE');
      expect(body.error.details?.[0]).toMatchObject({ path: 'phone' });
      expect(body.error.details?.[0]?.message).toContain('Awa Koné');
    }

    // Doublons probables signalés avant la saisie : téléphone, e-mail, nom proche.
    const byName = (
      await reception.get('/customers/duplicates?firstName=Awa&lastName=Kone').expect(200)
    ).body as CustomerCandidateDto[];
    expect(byName).toEqual([expect.objectContaining({ id: awa.id, reason: 'NAME' })]);
    const byPhone = (await reception.get('/customers/duplicates?phone=0707070707').expect(200))
      .body as CustomerCandidateDto[];
    expect(byPhone[0]).toMatchObject({ id: awa.id, reason: 'PHONE' });
    const self = (
      await reception.get(`/customers/duplicates?phone=0707070707&excludeId=${awa.id}`).expect(200)
    ).body as CustomerCandidateDto[];
    expect(self).toEqual([]);

    // Recherche par nom, par chiffres du téléphone ; l'administration technique n'y a pas accès.
    const list = async (q: string) =>
      (
        (await reception.get(`/customers?q=${encodeURIComponent(q)}`).expect(200))
          .body as CustomerListDto
      ).data;
    expect((await list('awa ko')).map((c) => c.id)).toEqual([awa.id]);
    expect((await list('07 07 07')).map((c) => c.id)).toEqual([awa.id]);
    expect(await list('fatou')).toEqual([]);
    await admin.get('/customers').expect(403);
    await admin.get(`/customers/${awa.id}`).expect(403);
  });

  it('modification tracée ; numéro déjà pris refusé', async () => {
    const awa = await create(reception, { firstName: 'Awa', phone: '0707070707' });
    const fatou = await create(reception, { firstName: 'Fatou', phone: '0505050505' });

    const updated = (
      await reception
        .put(`/customers/${awa.id}`, {
          firstName: 'Awa',
          lastName: 'Koné',
          phone: '0707070707',
          birthDay: 12,
          birthMonth: 3,
          notes: 'Cuir chevelu sensible',
          marketingConsent: true,
        })
        .expect(200)
    ).body as CustomerDetailDto;
    expect(updated).toMatchObject({
      lastName: 'Koné',
      birthDay: 12,
      birthMonth: 3,
      notes: 'Cuir chevelu sensible',
      marketingConsent: true,
    });
    const audit = await db.auditLog.findFirstOrThrow({ where: { action: 'customer.updated' } });
    expect(audit.before).toMatchObject({ lastName: null, notes: null });
    expect(audit.after).toMatchObject({ lastName: 'Koné', notes: 'Cuir chevelu sensible' });

    const taken = await reception.put(`/customers/${fatou.id}`, {
      firstName: 'Fatou',
      phone: '07 07 07 07 07',
    });
    expect(taken.status).toBe(409);
    expect((taken.body as ErrorBody).error.code).toBe('CUSTOMER_DUPLICATE');
  });

  it('fusion : historique déplacé, coordonnées complétées, réception limitée', async () => {
    const kept = await create(reception, { firstName: 'Awa', lastName: 'Koné' });
    const twin = await create(reception, {
      firstName: 'Awa',
      phone: '0707070707',
      email: 'awa@mail.ci',
      notes: 'Préfère le matin',
    });
    const today = new Date();
    const appointment = await db.appointment.create({
      data: {
        number: 'RDV-2026-09001',
        customerId: twin.id,
        status: 'CONFIRMED',
        channel: 'PHONE',
        startAt: new Date(today.getTime() + 86_400_000),
        endAt: new Date(today.getTime() + 90_000_000),
        requestedLabel: 'Nattes',
      },
    });
    const cash = (
      await owner.post('/payment-methods', { label: 'Espèces', type: 'CASH' }).expect(201)
    ).body as PaymentMethodDto;
    await reception
      .post('/payments', {
        kind: 'DEPOSIT',
        appointmentId: appointment.id,
        methodId: cash.id,
        amount: 2_000,
      })
      .expect(201);

    // La réception ne fusionne pas une fiche qui a des paiements.
    const denied = await reception.post(`/customers/${kept.id}/merge`, {
      sourceId: twin.id,
      reason: 'Même cliente',
    });
    expect(denied.status).toBe(403);
    expect((denied.body as ErrorBody).error.code).toBe('MERGE_NEEDS_OWNER');
    await owner
      .post(`/customers/${kept.id}/merge`, { sourceId: kept.id, reason: 'Même cliente' })
      .expect(409);

    const merged = (
      await owner
        .post(`/customers/${kept.id}/merge`, { sourceId: twin.id, reason: 'Même cliente' })
        .expect(201)
    ).body as CustomerDetailDto;
    expect(merged).toMatchObject({
      lastName: 'Koné',
      phoneE164: '+2250707070707',
      email: 'awa@mail.ci',
      notes: 'Fiche fusionnée : Préfère le matin',
      mergedFromCount: 1,
      stats: { upcoming: 1, paid: 2_000 },
    });
    expect(merged.appointments.map((a) => a.number)).toEqual(['RDV-2026-09001']);

    const absorbed = (await owner.get(`/customers/${twin.id}`).expect(200))
      .body as CustomerDetailDto;
    expect(absorbed).toMatchObject({ phoneE164: null, mergedInto: { id: kept.id } });
    await owner.put(`/customers/${twin.id}`, { firstName: 'Awa' }).expect(409);
    const list = (await reception.get('/customers').expect(200)).body as CustomerListDto;
    expect(list.data.map((c) => c.id)).toEqual([kept.id]);
    expect(await db.auditLog.count({ where: { action: 'customer.merged' } })).toBe(1);

    // Le numéro est passé sur la fiche conservée : une demande du site s'y rattache.
    expect(
      (await db.customer.findUniqueOrThrow({ where: { phoneE164: '+2250707070707' } })).id,
    ).toBe(kept.id);
  });
});
