import { describe, expect, it } from 'vitest';
import { computeLockUntil, LOCKOUT_MAX_MINUTES, LOCKOUT_THRESHOLD } from './lockout.js';

const NOW = new Date('2027-03-01T10:00:00.000Z');
const minutesAfterNow = (date: Date | null) =>
  date === null ? null : (date.getTime() - NOW.getTime()) / 60_000;

describe('computeLockUntil', () => {
  it('ne verrouille pas sous le seuil', () => {
    for (let n = 0; n < LOCKOUT_THRESHOLD; n++) {
      expect(computeLockUntil(n, NOW)).toBeNull();
    }
  });

  it('double la durée à chaque échec supplémentaire', () => {
    expect(minutesAfterNow(computeLockUntil(5, NOW))).toBe(1);
    expect(minutesAfterNow(computeLockUntil(6, NOW))).toBe(2);
    expect(minutesAfterNow(computeLockUntil(7, NOW))).toBe(4);
    expect(minutesAfterNow(computeLockUntil(10, NOW))).toBe(32);
  });

  it('plafonne la durée', () => {
    expect(minutesAfterNow(computeLockUntil(11, NOW))).toBe(LOCKOUT_MAX_MINUTES);
    expect(minutesAfterNow(computeLockUntil(50, NOW))).toBe(LOCKOUT_MAX_MINUTES);
  });
});
