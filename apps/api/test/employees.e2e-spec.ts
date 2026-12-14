import type { INestApplication } from '@nestjs/common';
import type { AbsenceCreatedDto, EmployeeDto, TodayAppointmentDto } from '@caprice/types';
import { addDays, EMPLOYEE_COLORS, salonClock } from '@caprice/validation';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { isOverlapViolation } from '../src/modules/employees/availability.js';
import {
  createAdminDb,
  createTestApp,
  createUser,
  loggedIn,
  resetDb,
  type TestClient,
} from './helpers.js';

interface ErrorBody {
  error: { code: string; message: string; details?: { path: string; message: string }[] };
}

describe('Personnel et attribution des rendez-vous (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;
  let owner: TestClient;
  let reception: TestClient;
  let admin: TestClient;
  const today = salonClock(new Date(), 'Africa/Abidjan').date;
  const tomorrow = addDays(today, 1);
  const later = addDays(today, 2);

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

  const hire = async (firstName: string, extra: object = {}) =>
    (await owner.post('/employees', { firstName, ...extra }).expect(201)).body as EmployeeDto;

  const booking = (overrides: Record<string, unknown> = {}) => ({
    firstName: 'Awa',
    phone: '07 00 00 00 51',
    channel: 'PHONE',
    label: 'Tresses afro',
    date: tomorrow,
    time: '09:30',
    durationMinutes: 120,
    ...overrides,
  });

  it('fiches réservées à la direction, absences saisies par la réception', async () => {
    const mariam = await hire('Mariam', {
      color: EMPLOYEE_COLORS[1].value,
      phone: '07 07 07 07 01',
    });
    expect(mariam).toMatchObject({
      displayName: 'Mariam',
      phoneE164: '+2250707070701',
      isActive: true,
      absences: [],
      upcomingAppointments: 0,
    });

    const refused = await reception.post('/employees', { firstName: 'Fatou' });
    expect(refused.status).toBe(403);
    expect((refused.body as ErrorBody).error.code).toBe('OWNER_ONLY');
    await reception.put(`/employees/${mariam.id}`, { firstName: 'Mariam' }).expect(403);
    await admin.get('/employees').expect(403);
    expect(((await reception.get('/employees').expect(200)).body as EmployeeDto[]).length).toBe(1);

    const added = (
      await reception
        .post(`/employees/${mariam.id}/absences`, {
          startDate: tomorrow,
          endDate: tomorrow,
          reason: 'Congé',
        })
        .expect(201)
    ).body as AbsenceCreatedDto;
    expect(added.employee.absences).toHaveLength(1);
    expect(added.employee.absences[0]).toMatchObject({
      startDate: tomorrow,
      endDate: tomorrow,
      reason: 'Congé',
    });
    expect(added.toReassign).toEqual([]);

    const past = await reception.post(`/employees/${mariam.id}/absences`, {
      startDate: addDays(today, -1),
      endDate: today,
    });
    expect(past.status).toBe(400);
    expect((past.body as ErrorBody).error.details?.[0]?.path).toBe('startDate');

    const overlap = await reception.post(`/employees/${mariam.id}/absences`, {
      startDate: today,
      endDate: later,
    });
    expect(overlap.status).toBe(400);

    const absenceId = added.employee.absences[0]!.id;
    const removed = (
      await reception.delete(`/employees/${mariam.id}/absences/${absenceId}`).expect(200)
    ).body as EmployeeDto;
    expect(removed.absences).toEqual([]);

    expect(await db.auditLog.count({ where: { action: 'employee.created' } })).toBe(1);
    expect(await db.auditLog.count({ where: { action: 'employee.absence_added' } })).toBe(1);
    expect(await db.auditLog.count({ where: { action: 'employee.absence_removed' } })).toBe(1);
  });

  it('une employée, un rendez-vous à la fois ; absences et départs respectés', async () => {
    const mariam = await hire('Mariam', { color: EMPLOYEE_COLORS[0].value });
    const fatou = await hire('Fatou');

    const first = (
      await reception.post('/appointments', booking({ employeeId: mariam.id })).expect(201)
    ).body as TodayAppointmentDto;
    expect(first).toMatchObject({
      employee: 'Mariam',
      employeeId: mariam.id,
      employeeColor: EMPLOYEE_COLORS[0].value,
    });

    // Chevauchement 10:30-12:30 avec 09:30-11:30.
    const clash = await reception.post(
      '/appointments',
      booking({ employeeId: mariam.id, time: '10:30', phone: '07 00 00 00 52' }),
    );
    expect(clash.status).toBe(409);
    const err = (clash.body as ErrorBody).error;
    expect(err.code).toBe('APPOINTMENT_CONFLICT');
    expect(err.details?.[0]?.path).toBe('employeeId');
    expect(err.message).toContain('09:30');
    expect(err.message).toContain(first.reference);

    // Bout à bout : 11:30 commence quand le premier finit.
    await reception
      .post('/appointments', booking({ employeeId: mariam.id, time: '11:30', durationMinutes: 30 }))
      .expect(201);
    // Une autre employée, ou personne, sur le même créneau : possible.
    await reception
      .post('/appointments', booking({ employeeId: fatou.id, time: '10:30' }))
      .expect(201);
    const unassigned = (
      await reception
        .post('/appointments', booking({ time: '10:00', phone: '07 00 00 00 53' }))
        .expect(201)
    ).body as TodayAppointmentDto;
    expect(unassigned.employee).toBeNull();

    // Attribution après coup : refusée si elle crée un chevauchement, sinon journalisée.
    const assignClash = await reception.put(`/appointments/${unassigned.id}/employee`, {
      employeeId: mariam.id,
    });
    expect(assignClash.status).toBe(409);
    const late = (
      await reception
        .post('/appointments', booking({ time: '16:00', durationMinutes: 60 }))
        .expect(201)
    ).body as TodayAppointmentDto;
    const assigned = (
      await reception
        .put(`/appointments/${late.id}/employee`, { employeeId: mariam.id })
        .expect(200)
    ).body as TodayAppointmentDto;
    expect(assigned.employee).toBe('Mariam');
    expect(await db.auditLog.count({ where: { action: 'appointment.assigned' } })).toBe(1);
    const unassign = (
      await reception.put(`/appointments/${late.id}/employee`, { employeeId: null }).expect(200)
    ).body as TodayAppointmentDto;
    expect(unassign.employeeId).toBeNull();

    // Un rendez-vous annulé libère le créneau.
    await reception
      .post(`/appointments/${first.id}/status`, { status: 'CANCELLED', reason: 'Empêchement' })
      .expect(201);
    await reception
      .post('/appointments', booking({ employeeId: mariam.id, time: '10:00', durationMinutes: 60 }))
      .expect(201);

    // Absence : plus d'attribution ce jour-là, et les rendez-vous déjà confiés sont signalés.
    const absence = (
      await reception
        .post(`/employees/${fatou.id}/absences`, { startDate: tomorrow, endDate: later })
        .expect(201)
    ).body as AbsenceCreatedDto;
    expect(absence.toReassign).toHaveLength(1);
    const absent = await reception.post(
      '/appointments',
      booking({ employeeId: fatou.id, date: later, time: '09:00', phone: '07 00 00 00 54' }),
    );
    expect(absent.status).toBe(400);
    expect((absent.body as ErrorBody).error.details?.[0]?.message).toContain('absente');

    // Départ : refusé tant qu'il lui reste des rendez-vous à venir.
    const leave = await owner.put(`/employees/${fatou.id}`, {
      firstName: 'Fatou',
      isActive: false,
    });
    expect(leave.status).toBe(409);
    expect((leave.body as ErrorBody).error.code).toBe('EMPLOYEE_HAS_APPOINTMENTS');

    // Garantie finale : la base refuse un chevauchement écrit sans passer par l'API.
    const row = await db.appointment.findUniqueOrThrow({ where: { id: assigned.id } });
    let dbError: unknown = null;
    try {
      await db.appointment.create({
        data: {
          number: 'RDV-TEST-99999',
          customerId: row.customerId,
          status: 'CONFIRMED',
          channel: 'PHONE',
          employeeId: mariam.id,
          startAt: new Date(`${tomorrow}T10:15:00Z`),
          endAt: new Date(`${tomorrow}T10:45:00Z`),
        },
      });
    } catch (e) {
      dbError = e;
    }
    expect(dbError).not.toBeNull();
    expect(isOverlapViolation(dbError)).toBe(true);
  });
});
