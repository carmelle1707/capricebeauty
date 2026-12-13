import { describe, expect, it } from 'vitest';
import { addDays, bookingRequestSchema } from './booking.js';

const base = { firstName: 'Awa', phone: '07 07 07 07 07' };

describe('bookingRequestSchema', () => {
  it('accepte une demande minimale et normalise le téléphone', () => {
    const parsed = bookingRequestSchema.parse(base);
    expect(parsed).toMatchObject({
      firstName: 'Awa',
      lastName: null,
      phone: '+2250707070707',
      serviceId: null,
      familySlug: null,
      requestedDate: null,
      timePreference: 'ANY',
      message: null,
    });
  });

  it('traite les champs facultatifs laissés vides comme absents', () => {
    const parsed = bookingRequestSchema.parse({
      ...base,
      lastName: '',
      requestedDate: '',
      familySlug: '',
      message: '  ',
      website: '',
    });
    expect(parsed).toMatchObject({
      lastName: null,
      requestedDate: null,
      familySlug: null,
      message: null,
    });
  });

  it('refuse un prénom vide et un numéro invalide', () => {
    const result = bookingRequestSchema.safeParse({ firstName: ' ', phone: '123' });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['firstName', 'phone']));
  });

  it('refuse une date mal formée et une famille avec des caractères inattendus', () => {
    expect(bookingRequestSchema.safeParse({ ...base, requestedDate: '15/12/2026' }).success).toBe(
      false,
    );
    expect(
      bookingRequestSchema.safeParse({ ...base, familySlug: 'onglerie<script>' }).success,
    ).toBe(false);
  });

  it('refuse le champ piège rempli et les champs inconnus', () => {
    expect(bookingRequestSchema.safeParse({ ...base, website: 'http://spam' }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...base, status: 'CONFIRMED' }).success).toBe(false);
  });

  it('limite la longueur du message', () => {
    expect(bookingRequestSchema.safeParse({ ...base, message: 'x'.repeat(501) }).success).toBe(
      false,
    );
  });
});

describe('addDays', () => {
  it('passe les fins de mois et d’année', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-02-28', 180)).toBe('2026-08-27');
  });
});
