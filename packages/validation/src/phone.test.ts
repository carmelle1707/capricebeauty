import { describe, expect, it } from 'vitest';
import { normalizePhone, phoneSchema, toWhatsAppNumber } from './phone.js';

describe('normalizePhone', () => {
  it.each([
    '0707070707',
    '07 07 07 07 07',
    '07.07.07.07.07',
    '07-07-07-07-07',
    '+225 07 07 07 07 07',
    '+2250707070707',
    '00225 0707070707',
    '2250707070707',
    ' (+225) 07 07 07 07 07 ',
  ])('normalise « %s » vers le même numéro E.164', (input) => {
    expect(normalizePhone(input)).toBe('+2250707070707');
  });

  it.each(['0101010101', '0505050505', '2722222222', '2121212121', '2525252525'])(
    'accepte les préfixes ivoiriens valides (%s)',
    (input) => {
      expect(normalizePhone(input)).toBe(`+225${input}`);
    },
  );

  it.each(['+33 6 12 34 56 78', '0033612345678'])('accepte un numéro étranger (%s)', (input) => {
    expect(normalizePhone(input)).toBe('+33612345678');
  });

  it.each([
    '',
    '   ',
    '0707',
    '070707070', // 9 chiffres
    '07070707070', // 11 chiffres
    '0907070707', // préfixe inexistant
    '+225 09 07 07 07 07',
    '+225 707070707', // ancien format à 8 chiffres
    'abc0707070707',
    '+33 6 12',
  ])('refuse « %s »', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe('phoneSchema', () => {
  it('renvoie la forme normalisée', () => {
    expect(phoneSchema.parse('07 07 07 07 07')).toBe('+2250707070707');
  });

  it('produit une erreur lisible pour un numéro invalide', () => {
    const result = phoneSchema.safeParse('12');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Numéro de téléphone invalide.');
  });
});

describe('toWhatsAppNumber', () => {
  it('retire le + pour les liens wa.me', () => {
    expect(toWhatsAppNumber('+2250707070707')).toBe('2250707070707');
  });
});
