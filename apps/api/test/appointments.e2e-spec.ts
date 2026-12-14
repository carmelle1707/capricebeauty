import type { INestApplication } from '@nestjs/common';
import type { DayAppointmentsDto, TodayAppointmentDto } from '@caprice/types';
import { addDays, salonClock } from '@caprice/validation';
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
  error: { code: string; details?: { path: string }[] };
}

describe('Rendez-vous de la réception (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;
  let reception: TestClient;
  const today = salonClock(new Date(), 'Africa/Abidjan').date;
  const tomorrow = addDays(today, 1);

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
    reception = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
  });

  const phoneBooking = (overrides: Record<string, unknown> = {}) => ({
    firstName: 'Mariam',
    phone: '07 00 00 00 41',
    channel: 'PHONE',
    label: 'Tresses afro',
    date: tomorrow,
    time: '09:30',
    durationMinutes: 120,
    ...overrides,
  });

  it('confirme une demande du site sur un créneau, une seule fois', async () => {
    const customer = await db.customer.create({
      data: { firstName: 'Awa', phoneE164: '+2250700000042' },
    });
    const request = await db.appointment.create({
      data: {
        number: 'RDV-2026-09001',
        customerId: customer.id,
        status: 'REQUESTED',
        channel: 'WEBSITE',
        requestedLabel: 'Onglerie',
      },
    });

    const res = await reception.post(`/appointments/${request.id}/schedule`, {
      date: tomorrow,
      time: '14:00',
      durationMinutes: 60,
    });
    expect(res.status).toBe(201);
    const body = res.body as TodayAppointmentDto;
    expect(body.status).toBe('CONFIRMED');
    // Abidjan = UTC : 14 h au salon = 14 h UTC.
    expect(body.startAt).toBe(`${tomorrow}T14:00:00.000Z`);
    expect(body.endAt).toBe(`${tomorrow}T15:00:00.000Z`);

    const again = await reception.post(`/appointments/${request.id}/schedule`, {
      date: tomorrow,
      time: '15:00',
      durationMinutes: 60,
    });
    expect(again.status).toBe(409);

    const log = await db.auditLog.findFirst({ where: { action: 'appointment.scheduled' } });
    expect(log?.entityId).toBe(request.id);
  });

  it('crée un rendez-vous par téléphone et suit son parcours jusqu’à la fin', async () => {
    const res = await reception.post('/appointments', phoneBooking({ date: today }));
    expect(res.status).toBe(201);
    const created = res.body as TodayAppointmentDto;
    expect(created).toMatchObject({ status: 'CONFIRMED', subject: 'Tresses afro' });
    expect(created.reference).toMatch(/^RDV-\d{4}-\d{5}$/);

    const customer = await db.customer.findUnique({ where: { phoneE164: '+2250700000041' } });
    expect(customer).toMatchObject({ firstName: 'Mariam', source: 'PHONE' });

    for (const status of ['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED']) {
      const step = await reception.post(`/appointments/${created.id}/status`, { status });
      expect(step.status).toBe(201);
      expect((step.body as TodayAppointmentDto).status).toBe(status);
    }

    const late = await reception.post(`/appointments/${created.id}/status`, {
      status: 'CANCELLED',
      reason: 'Erreur de saisie',
    });
    expect(late.status).toBe(409);
    expect((late.body as ErrorBody).error.code).toBe('INVALID_TRANSITION');

    const row = await db.appointment.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.checkedInAt).not.toBeNull();
    expect(row.startedAt).not.toBeNull();
    expect(row.completedAt).not.toBeNull();
  });

  it('exige un motif pour annuler et le garde dans le journal', async () => {
    const created = (await reception.post('/appointments', phoneBooking()))
      .body as TodayAppointmentDto;

    const noReason = await reception.post(`/appointments/${created.id}/status`, {
      status: 'CANCELLED',
    });
    expect(noReason.status).toBe(400);

    const ok = await reception.post(`/appointments/${created.id}/status`, {
      status: 'CANCELLED',
      reason: 'La cliente a un empêchement',
    });
    expect(ok.status).toBe(201);
    const row = await db.appointment.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.cancellationReason).toBe('La cliente a un empêchement');
    expect(row.cancelledById).not.toBeNull();

    const log = await db.auditLog.findFirst({ where: { action: 'appointment.cancelled' } });
    expect(log?.reason).toBe('La cliente a un empêchement');

    const day = (await reception.get(`/appointments?date=${tomorrow}`).expect(200))
      .body as DayAppointmentsDto;
    expect(day.appointments.map((a) => a.status)).toEqual(['CANCELLED']);
  });

  it('refuse un jour passé', async () => {
    const res = await reception.post('/appointments', phoneBooking({ date: addDays(today, -1) }));
    expect(res.status).toBe(400);
    expect((res.body as ErrorBody).error.details?.[0]?.path).toBe('date');
  });

  it('est fermé à l’administration technique', async () => {
    const admin = await loggedIn(app, (await createUser(db, 'SUPER_ADMIN')).email);
    await admin.get('/appointments').expect(403);
    expect((await admin.post('/appointments', phoneBooking())).status).toBe(403);
  });
});
