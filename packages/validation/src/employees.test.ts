import { describe, expect, it } from 'vitest';
import { scheduleAppointmentSchema } from './appointments.js';
import {
  absenceSchema,
  assignEmployeeSchema,
  EMPLOYEE_COLORS,
  employeeSchema,
} from './employees.js';

describe('employeeSchema', () => {
  it('reprend le prénom comme nom de planning et normalise le téléphone', () => {
    const r = employeeSchema.parse({ firstName: ' Mariam ', phone: '07 07 07 07 07' });
    expect(r.displayName).toBe('Mariam');
    expect(r.phone).toBe('+2250707070707');
    expect(r.isActive).toBe(true);
    expect(r.color).toBeNull();
    expect(r.hiredOn).toBeNull();
  });

  it('refuse une couleur hors palette', () => {
    const r = employeeSchema.safeParse({ firstName: 'Mariam', color: '#FF00FF' });
    expect(r.success).toBe(false);
    expect(
      employeeSchema.parse({ firstName: 'Mariam', color: EMPLOYEE_COLORS[0].value }).color,
    ).toBe(EMPLOYEE_COLORS[0].value);
  });

  it('a des couleurs toutes différentes', () => {
    expect(new Set(EMPLOYEE_COLORS.map((c) => c.value)).size).toBe(EMPLOYEE_COLORS.length);
  });
});

describe('absenceSchema', () => {
  it('accepte une journée et refuse une fin avant le début', () => {
    expect(
      absenceSchema.safeParse({ startDate: '2026-12-20', endDate: '2026-12-20' }).success,
    ).toBe(true);
    const r = absenceSchema.safeParse({ startDate: '2026-12-20', endDate: '2026-12-19' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['endDate']);
  });
});

describe('attribution', () => {
  it('« pas encore attribué » donne null', () => {
    expect(assignEmployeeSchema.parse({ employeeId: null }).employeeId).toBeNull();
    const slot = scheduleAppointmentSchema.parse({
      date: '2026-12-20',
      time: '09:30',
      durationMinutes: 60,
      employeeId: '',
    });
    expect(slot.employeeId).toBeNull();
  });
});
