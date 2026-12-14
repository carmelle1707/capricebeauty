import { describe, expect, it } from 'vitest';
import { orderRequestSchema, productCreateSchema, stockEntrySchema } from './products.js';

const id = '0195f0a0-0000-7000-8000-000000000001';
const id2 = '0195f0a0-0000-7000-8000-000000000002';

describe('productCreateSchema', () => {
  const base = { categoryId: id, name: 'Huile nourrissante', price: 3500 };

  it('applique les valeurs par défaut', () => {
    expect(productCreateSchema.parse(base)).toMatchObject({
      costPrice: null,
      description: null,
      trackStock: true,
      initialStock: 0,
      isPublic: true,
    });
  });

  it('refuse un prix nul ou décimal', () => {
    expect(productCreateSchema.safeParse({ ...base, price: 0 }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...base, price: 12.5 }).success).toBe(false);
  });

  it('refuse un stock initial négatif', () => {
    expect(productCreateSchema.safeParse({ ...base, initialStock: -1 }).success).toBe(false);
  });
});

describe('stockEntrySchema', () => {
  it('accepte une entrée sans motif', () => {
    expect(stockEntrySchema.safeParse({ type: 'PURCHASE', quantity: 12 }).success).toBe(true);
  });

  it('exige un motif pour une perte et un inventaire', () => {
    expect(stockEntrySchema.safeParse({ type: 'LOSS', quantity: 1 }).success).toBe(false);
    expect(stockEntrySchema.safeParse({ type: 'ADJUSTMENT', quantity: 0 }).success).toBe(false);
    expect(
      stockEntrySchema.safeParse({ type: 'ADJUSTMENT', quantity: 0, reason: 'Inventaire du mois' })
        .success,
    ).toBe(true);
  });

  it('refuse une entrée ou une perte de zéro unité', () => {
    expect(stockEntrySchema.safeParse({ type: 'PURCHASE', quantity: 0 }).success).toBe(false);
  });
});

describe('orderRequestSchema', () => {
  const base = {
    firstName: 'Awa',
    phone: '07 00 00 00 01',
    items: [{ productId: id, quantity: 2 }],
  };

  it('normalise le téléphone et retient le retrait par défaut', () => {
    expect(orderRequestSchema.parse(base)).toMatchObject({
      phone: '+2250700000001',
      fulfillmentMethod: 'PICKUP',
      deliveryAddress: null,
    });
  });

  it('refuse un panier vide ou un produit en double', () => {
    expect(orderRequestSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(
      orderRequestSchema.safeParse({
        ...base,
        items: [
          { productId: id, quantity: 1 },
          { productId: id, quantity: 1 },
        ],
      }).success,
    ).toBe(false);
    expect(
      orderRequestSchema.safeParse({
        ...base,
        items: [
          { productId: id, quantity: 1 },
          { productId: id2, quantity: 3 },
        ],
      }).success,
    ).toBe(true);
  });

  it('exige une adresse pour une livraison', () => {
    expect(orderRequestSchema.safeParse({ ...base, fulfillmentMethod: 'DELIVERY' }).success).toBe(
      false,
    );
  });

  it('refuse un prix envoyé par le navigateur', () => {
    expect(
      orderRequestSchema.safeParse({ ...base, items: [{ productId: id, quantity: 1, price: 1 }] })
        .success,
    ).toBe(false);
  });
});
