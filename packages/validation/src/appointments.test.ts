import { describe, expect, it } from 'vitest';
import {
  appointmentStatusSchema,
  canTransition,
  createAppointmentSchema,
  minutesOf,
  scheduleAppointmentSchema,
} from './appointments.js';

describe('rendez-vous', () => {
  it('accepte un créneau valide et convertit la durée', () => {
    expect(
      scheduleAppointmentSchema.parse({ date: '2026-12-15', time: '09:30', durationMinutes: '90' }),
    ).toEqual({ date: '2026-12-15', time: '09:30', durationMinutes: 90, employeeId: null });
  });

  it('refuse une heure ou une durée invalides', () => {
    expect(
      scheduleAppointmentSchema.safeParse({
        date: '2026-12-15',
        time: '25:00',
        durationMinutes: 60,
      }).success,
    ).toBe(false);
    expect(
      scheduleAppointmentSchema.safeParse({ date: '2026-12-15', time: '09:00', durationMinutes: 5 })
        .success,
    ).toBe(false);
  });

  it('exige une prestation ou une description', () => {
    const base = {
      firstName: 'Awa',
      phone: '0700000000',
      channel: 'PHONE',
      date: '2026-12-15',
      time: '10:00',
      durationMinutes: 60,
    };
    const res = createAppointmentSchema.safeParse(base);
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.path).toEqual(['label']);
    expect(createAppointmentSchema.safeParse({ ...base, label: 'Tresses' }).success).toBe(true);
  });

  it('exige un motif pour annuler', () => {
    expect(appointmentStatusSchema.safeParse({ status: 'CANCELLED' }).success).toBe(false);
    expect(
      appointmentStatusSchema.safeParse({ status: 'CANCELLED', reason: 'Cliente malade' }).success,
    ).toBe(true);
    expect(appointmentStatusSchema.safeParse({ status: 'CHECKED_IN' }).success).toBe(true);
  });

  it('suit le parcours d’un rendez-vous', () => {
    expect(canTransition('CONFIRMED', 'CHECKED_IN')).toBe(true);
    expect(canTransition('CHECKED_IN', 'IN_PROGRESS')).toBe(true);
    expect(canTransition('IN_PROGRESS', 'COMPLETED')).toBe(true);
    expect(canTransition('CONFIRMED', 'COMPLETED')).toBe(false);
    expect(canTransition('COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransition('REQUESTED', 'CANCELLED')).toBe(true);
  });

  it('convertit une heure en minutes', () => {
    expect(minutesOf('09:30')).toBe(570);
  });
});
