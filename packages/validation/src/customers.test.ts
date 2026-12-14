import { describe, expect, it } from 'vitest';
import { customerSchema, mergeCustomerSchema, phoneDigits } from './customers.js';

describe('fiches clientes', () => {
  it('prénom obligatoire, le reste facultatif ; téléphone normalisé', () => {
    expect(customerSchema.safeParse({ firstName: 'A' }).success).toBe(false);
    const ok = customerSchema.parse({ firstName: ' Awa ', phone: '07 07 07 07 07', email: '' });
    expect(ok).toMatchObject({
      firstName: 'Awa',
      lastName: null,
      phone: '+2250707070707',
      whatsapp: null,
      email: null,
      birthDay: null,
      birthMonth: null,
      marketingConsent: false,
    });
    expect(customerSchema.safeParse({ firstName: 'Awa', phone: '12' }).success).toBe(false);
  });

  it('e-mail en minuscules et vérifié', () => {
    expect(customerSchema.parse({ firstName: 'Awa', email: 'Awa@Mail.CI' }).email).toBe(
      'awa@mail.ci',
    );
    expect(customerSchema.safeParse({ firstName: 'Awa', email: 'awa@' }).success).toBe(false);
  });

  it('anniversaire : jour et mois ensemble, date possible', () => {
    expect(customerSchema.safeParse({ firstName: 'Awa', birthDay: 12 }).success).toBe(false);
    expect(
      customerSchema.safeParse({ firstName: 'Awa', birthDay: 31, birthMonth: 4 }).success,
    ).toBe(false);
    expect(
      customerSchema.safeParse({ firstName: 'Awa', birthDay: 29, birthMonth: 2 }).success,
    ).toBe(true);
  });

  it('fusion : motif obligatoire', () => {
    const sourceId = '0190a8f0-0000-7000-8000-000000000001';
    expect(mergeCustomerSchema.safeParse({ sourceId, reason: '' }).success).toBe(false);
    expect(mergeCustomerSchema.safeParse({ sourceId, reason: 'Même cliente' }).success).toBe(true);
  });

  it('recherche : chiffres du téléphone à partir de 4', () => {
    expect(phoneDigits('07 07')).toBe('0707');
    expect(phoneDigits('Awa 12')).toBeNull();
  });
});
