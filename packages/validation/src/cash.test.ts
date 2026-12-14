import { describe, expect, it } from 'vitest';
import {
  closeCashDaySchema,
  createPaymentSchema,
  expectedCashOf,
  createSaleSchema,
  paymentMethodSchema,
  refundSchema,
  settlementOf,
} from './cash.js';

const id = '0190a8f0-0000-7000-8000-000000000001';

describe('caisse', () => {
  it('statut de règlement', () => {
    expect(settlementOf(10_000, 0, 0)).toBe('UNPAID');
    expect(settlementOf(10_000, 4_000, 0)).toBe('PARTIALLY_PAID');
    expect(settlementOf(10_000, 10_000, 0)).toBe('PAID');
    expect(settlementOf(10_000, 10_000, 3_000)).toBe('PARTIALLY_REFUNDED');
    expect(settlementOf(10_000, 10_000, 10_000)).toBe('REFUNDED');
    expect(settlementOf(0, 0, 0)).toBe('PAID');
  });

  it('un ticket a au moins une ligne et des montants entiers', () => {
    expect(createSaleSchema.safeParse({ items: [] }).success).toBe(false);
    expect(
      createSaleSchema.safeParse({
        items: [{ type: 'SERVICE', serviceId: id, unitPrice: 2500.5 }],
      }).success,
    ).toBe(false);
    const ok = createSaleSchema.parse({
      items: [
        { type: 'SERVICE', serviceId: id, unitPrice: 15_000 },
        { type: 'PRODUCT', productId: id, quantity: 2 },
      ],
      payment: { methodId: id, amount: 5_000 },
    });
    expect(ok.discount).toBe(0);
    expect(ok.items[0]).toMatchObject({ quantity: 1 });
  });

  it('encaissement sur un ticket, acompte sur un rendez-vous', () => {
    const base = { methodId: id, amount: 1_000 };
    expect(createPaymentSchema.safeParse({ ...base, kind: 'PAYMENT', saleId: id }).success).toBe(
      true,
    );
    expect(
      createPaymentSchema.safeParse({ ...base, kind: 'PAYMENT', appointmentId: id }).success,
    ).toBe(false);
    expect(
      createPaymentSchema.safeParse({ ...base, kind: 'DEPOSIT', appointmentId: id }).success,
    ).toBe(true);
    expect(
      createPaymentSchema.safeParse({ ...base, kind: 'PAYMENT', saleId: id, amount: 0 }).success,
    ).toBe(false);
  });

  it('un remboursement exige un motif', () => {
    expect(refundSchema.safeParse({ amount: 500, methodId: id, reason: '' }).success).toBe(false);
    expect(
      refundSchema.safeParse({ amount: 500, methodId: id, reason: 'Erreur de prix' }).success,
    ).toBe(true);
  });

  it('moyen de paiement : nom et type obligatoires', () => {
    expect(paymentMethodSchema.safeParse({ label: 'W', type: 'CASH' }).success).toBe(false);
    expect(paymentMethodSchema.safeParse({ label: 'Wave', type: 'MOBILE_MONEY' }).success).toBe(
      true,
    );
  });
  it('clôture : espèces attendues et saisie', () => {
    expect(
      expectedCashOf(5_000, [
        { kind: 'PAYMENT', amount: 15_000 },
        { kind: 'DEPOSIT', amount: 2_000 },
        { kind: 'REFUND', amount: 3_000 },
      ]),
    ).toBe(19_000);
    expect(closeCashDaySchema.parse({ date: '2026-12-14', countedCash: 0 })).toMatchObject({
      openingFloat: 0,
      note: null,
    });
    expect(closeCashDaySchema.safeParse({ date: '14/12/2026', countedCash: 0 }).success).toBe(
      false,
    );
    expect(closeCashDaySchema.safeParse({ date: '2026-12-14', countedCash: -1 }).success).toBe(
      false,
    );
  });
});
