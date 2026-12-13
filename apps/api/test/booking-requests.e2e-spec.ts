import type { INestApplication } from '@nestjs/common';
import type {
  ApiErrorBody,
  BookingRequestDto,
  BookingRequestResultDto,
  ServiceCategoryDto,
  ServiceDto,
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

const errorCode = (body: unknown) => (body as ApiErrorBody).error.code;
const errorPaths = (body: unknown) =>
  ((body as ApiErrorBody).error.details as { path: string }[] | undefined)?.map((d) => d.path);

describe('Demandes de rendez-vous du site (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;

  const today = () => salonClock(new Date(), 'Africa/Abidjan').date;

  /** Visiteuse anonyme : récupère d'abord son jeton CSRF, comme le site. */
  async function visitor() {
    const client = new TestClient(app);
    client.captureCsrf(await client.get('/auth/csrf'));
    return client;
  }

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

  it('enregistre une demande « à préciser » sans bloquer de créneau', async () => {
    const res = await (
      await visitor()
    ).post('/public/booking-requests', {
      firstName: 'Awa',
      phone: '07 07 07 07 07',
    });
    expect(res.status).toBe(201);
    const body = res.body as BookingRequestResultDto;
    expect(body.reference).toBe(`RDV-${today().slice(0, 4)}-00001`);
    // Aucun numéro WhatsApp configuré : pas de lien inventé.
    expect(body.whatsappUrl).toBeNull();

    const rdv = await db.appointment.findFirstOrThrow({ include: { customer: true, items: true } });
    expect(rdv).toMatchObject({
      status: 'REQUESTED',
      channel: 'WEBSITE',
      startAt: null,
      endAt: null,
      requestedLabel: 'À préciser',
      createdById: null,
    });
    expect(rdv.items).toHaveLength(0);
    expect(rdv.customer).toMatchObject({ firstName: 'Awa', phoneE164: '+2250707070707' });
  });

  it('numérote sans trou et réutilise la fiche d’une cliente connue', async () => {
    const client = await visitor();
    await client.post('/public/booking-requests', { firstName: 'Awa', phone: '0707070707' });
    const res = await client.post('/public/booking-requests', {
      firstName: 'Awa B.',
      phone: '+225 07 07 07 07 07',
    });
    expect((res.body as BookingRequestResultDto).reference).toMatch(/-00002$/);
    const customers = await db.customer.findMany();
    expect(customers).toHaveLength(1);
    // Le formulaire public ne réécrit pas le nom enregistré.
    expect(customers[0]!.firstName).toBe('Awa');
  });

  it('nomme la prestation choisie et prépare le message WhatsApp du salon', async () => {
    await db.salonSettings.update({
      where: { id: 1 },
      data: { whatsappE164: '+2250102030405' },
    });
    const owner = await loggedIn(app, (await createUser(db, 'OWNER')).email);
    const catalog = (await owner.get('/services/catalog')).body as ServiceCategoryDto[];
    const onglerie = catalog.find((c) => c.slug === 'onglerie')!;
    const service = (
      await owner.post('/services', {
        categoryId: onglerie.id,
        name: 'Pose de gel',
        priceType: 'FIXED',
        price: 8000,
        priceMax: null,
        durationMinutes: 60,
      })
    ).body as ServiceDto;

    const date = today();
    const res = await (
      await visitor()
    ).post('/public/booking-requests', {
      firstName: 'Mariam',
      lastName: 'K.',
      phone: '0505050505',
      serviceId: service.id,
      requestedDate: date,
      timePreference: 'MORNING',
      message: 'Première visite',
    });
    expect(res.status).toBe(201);
    const { whatsappUrl, reference } = res.body as BookingRequestResultDto;
    expect(whatsappUrl).toMatch(/^https:\/\/wa\.me\/2250102030405\?text=/);
    const text = decodeURIComponent(whatsappUrl!.split('text=')[1]!);
    expect(text).toContain(`Référence : ${reference}`);
    expect(text).toContain('Prestation : Pose de gel (Onglerie)');
    expect(text).toContain('Moment : plutôt le matin');
    expect(text).toContain('Nom : Mariam K.');

    const rdv = await db.appointment.findFirstOrThrow({ include: { items: true } });
    expect(rdv.items[0]).toMatchObject({
      serviceNameSnapshot: 'Pose de gel',
      priceSnapshot: 8000,
      durationMinutes: 60,
    });
    expect(await db.whatsAppMessageLog.count({ where: { appointmentId: rdv.id } })).toBe(1);
    expect(await db.notification.count({ where: { recipientRole: 'RECEPTIONIST' } })).toBe(1);
    const audit = await db.auditLog.findMany({ where: { entityId: rdv.id } });
    expect(audit.map((a) => [a.action, a.actorId])).toEqual([['appointment.requested', null]]);
  });

  it('accepte une famille sans prestation saisie', async () => {
    const res = await (
      await visitor()
    ).post('/public/booking-requests', {
      firstName: 'Fatou',
      phone: '0101010101',
      familySlug: 'tresses-afro',
    });
    expect(res.status).toBe(201);
    const rdv = await db.appointment.findFirstOrThrow();
    expect(rdv.requestedLabel).toBe('Tresses afro (prestation à préciser)');
  });

  it('refuse une date passée, trop lointaine, une famille ou une prestation inconnue', async () => {
    const client = await visitor();
    const base = { firstName: 'Awa', phone: '0707070707' };
    const cases: [object, string][] = [
      [{ requestedDate: '2020-01-01' }, 'requestedDate'],
      [{ requestedDate: '2099-01-01' }, 'requestedDate'],
      [{ familySlug: 'massages' }, 'familySlug'],
      [{ serviceId: '0190a000-0000-7000-8000-000000000000' }, 'serviceId'],
    ];
    for (const [extra, path] of cases) {
      const res = await client.post('/public/booking-requests', { ...base, ...extra });
      expect(res.status).toBe(400);
      expect(errorCode(res.body)).toBe('VALIDATION_ERROR');
      expect(errorPaths(res.body)).toEqual([path]);
    }
    expect(await db.appointment.count()).toBe(0);
    expect(await db.customer.count()).toBe(0);
  });

  it('refuse les robots (champ piège) et les envois sans jeton CSRF', async () => {
    const bot = await (
      await visitor()
    ).post('/public/booking-requests', {
      firstName: 'Bot',
      phone: '0707070707',
      website: 'http://spam.example',
    });
    expect(bot.status).toBe(400);
    const noCsrf = await new TestClient(app).post('/public/booking-requests', {
      firstName: 'Awa',
      phone: '0707070707',
    });
    expect(noCsrf.status).toBe(403);
    expect(await db.appointment.count()).toBe(0);
  });

  it('la réception voit les demandes ; l’administration technique et les visiteurs non', async () => {
    await (
      await visitor()
    ).post('/public/booking-requests', {
      firstName: 'Awa',
      phone: '0707070707',
      familySlug: 'onglerie',
      requestedDate: today(),
    });
    const reception = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
    const res = await reception.get('/booking-requests');
    expect(res.status).toBe(200);
    const list = res.body as BookingRequestDto[];
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      subject: 'Onglerie (prestation à préciser)',
      requestedDate: today(),
      customer: { firstName: 'Awa', phoneE164: '+2250707070707' },
    });

    const admin = await loggedIn(app, (await createUser(db, 'SUPER_ADMIN')).email);
    expect((await admin.get('/booking-requests')).status).toBe(403);
    expect((await new TestClient(app).get('/booking-requests')).status).toBe(401);
  });
});
