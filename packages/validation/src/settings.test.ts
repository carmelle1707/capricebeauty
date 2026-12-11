import { describe, expect, it } from 'vitest';
import { closureDaySchema, openingHoursSchema, updateSalonSettingsSchema } from './settings.js';

const week = (overrides: Partial<Record<number, object>> = {}) =>
  [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    isClosed: false,
    isOnRequest: false,
    openMinute: null,
    closeMinute: null,
    ...overrides[weekday],
  }));

describe('updateSalonSettingsSchema', () => {
  it('accepte une modification partielle et normalise les numéros', () => {
    const result = updateSalonSettingsSchema.parse({ whatsappE164: '07 07 07 07 07' });
    expect(result).toEqual({ whatsappE164: '+2250707070707' });
  });

  it('refuse un objet vide', () => {
    expect(updateSalonSettingsSchema.safeParse({}).success).toBe(false);
  });

  it('refuse un lien de réseau social non https', () => {
    const result = updateSalonSettingsSchema.safeParse({
      socialLinks: { instagram: 'http://instagram.com/salon' },
    });
    expect(result.success).toBe(false);
  });

  it('refuse un réseau social inconnu', () => {
    const result = updateSalonSettingsSchema.safeParse({
      socialLinks: { myspace: 'https://myspace.com/salon' },
    });
    expect(result.success).toBe(false);
  });

  it('refuse une autre devise que le FCFA', () => {
    expect(updateSalonSettingsSchema.safeParse({ currency: 'EUR' }).success).toBe(false);
  });

  it('refuse un fuseau horaire inconnu', () => {
    expect(updateSalonSettingsSchema.safeParse({ timezone: 'Afrique/Nulle-part' }).success).toBe(
      false,
    );
  });

  it('accepte Africa/Abidjan', () => {
    expect(updateSalonSettingsSchema.safeParse({ timezone: 'Africa/Abidjan' }).success).toBe(true);
  });
});

describe('openingHoursSchema', () => {
  it('accepte une semaine non renseignée', () => {
    expect(openingHoursSchema.safeParse(week()).success).toBe(true);
  });

  it('accepte des horaires cohérents, un jour fermé et un jour sur demande', () => {
    const result = openingHoursSchema.safeParse(
      week({
        1: { openMinute: 8 * 60, closeMinute: 19 * 60 },
        6: { isClosed: true },
        7: { isOnRequest: true },
      }),
    );
    expect(result.success).toBe(true);
  });

  it('refuse une fermeture avant l’ouverture', () => {
    const result = openingHoursSchema.safeParse(
      week({ 2: { openMinute: 19 * 60, closeMinute: 8 * 60 } }),
    );
    expect(result.success).toBe(false);
  });

  it('refuse une semaine incomplète ou avec un jour en double', () => {
    expect(openingHoursSchema.safeParse(week().slice(0, 6)).success).toBe(false);
    const duplicated = week();
    duplicated[6] = { ...duplicated[6]!, weekday: 1 };
    expect(openingHoursSchema.safeParse(duplicated).success).toBe(false);
  });
});

describe('closureDaySchema', () => {
  it('exige une date ISO', () => {
    expect(closureDaySchema.safeParse({ date: '2027-01-01' }).success).toBe(true);
    expect(closureDaySchema.safeParse({ date: '01/01/2027' }).success).toBe(false);
  });
});
