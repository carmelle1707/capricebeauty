import { describe, expect, it } from 'vitest';
import { fcfaAmountSchema, MAX_AMOUNT_FCFA, positiveFcfaAmountSchema } from './money.js';

describe('fcfaAmountSchema', () => {
  it.each([0, 1, 25_000, MAX_AMOUNT_FCFA])('accepte %d', (value) => {
    expect(fcfaAmountSchema.parse(value)).toBe(value);
  });

  it.each([-1, 12.5, MAX_AMOUNT_FCFA + 1, Number.NaN, Number.POSITIVE_INFINITY])(
    'refuse %d',
    (value) => {
      expect(fcfaAmountSchema.safeParse(value).success).toBe(false);
    },
  );

  it('refuse une chaîne, même numérique', () => {
    expect(fcfaAmountSchema.safeParse('25000').success).toBe(false);
  });

  it('explique pourquoi un montant décimal est refusé', () => {
    const result = fcfaAmountSchema.safeParse(1500.5);
    expect(result.error?.issues[0]?.message).toBe('Le montant en FCFA doit être un nombre entier.');
  });
});

describe('positiveFcfaAmountSchema', () => {
  it('refuse 0', () => {
    expect(positiveFcfaAmountSchema.safeParse(0).success).toBe(false);
  });

  it('accepte un montant positif', () => {
    expect(positiveFcfaAmountSchema.parse(5_000)).toBe(5_000);
  });
});
