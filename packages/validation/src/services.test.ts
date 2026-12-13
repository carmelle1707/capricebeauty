import { describe, expect, it } from 'vitest';
import { serviceCategorySchema, serviceSchema, slugify } from './services.js';

const base = {
  categoryId: '01938f4e-7b2a-7c3d-8e9f-0a1b2c3d4e5f',
  name: 'Knotless',
  priceType: 'FIXED' as const,
  price: 15000,
  priceMax: null,
  durationMinutes: 180,
};

describe('serviceSchema', () => {
  it('accepte un prix fixe et applique les valeurs par défaut', () => {
    const parsed = serviceSchema.parse(base);
    expect(parsed).toMatchObject({ isPublic: true, isActive: true, shortDescription: null });
  });

  it('exige un montant hors devis', () => {
    expect(serviceSchema.safeParse({ ...base, price: null }).success).toBe(false);
  });

  it('refuse un montant sur devis', () => {
    expect(serviceSchema.safeParse({ ...base, priceType: 'ON_QUOTE' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...base, priceType: 'ON_QUOTE', price: null }).success).toBe(
      true,
    );
  });

  it('exige une fourchette croissante', () => {
    const range = { ...base, priceType: 'RANGE' as const };
    expect(serviceSchema.safeParse(range).success).toBe(false);
    expect(serviceSchema.safeParse({ ...range, priceMax: 15000 }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...range, priceMax: 25000 }).success).toBe(true);
  });

  it('refuse un maximum hors fourchette', () => {
    expect(serviceSchema.safeParse({ ...base, priceMax: 20000 }).success).toBe(false);
  });

  it('refuse les montants à virgule et les durées absurdes', () => {
    expect(serviceSchema.safeParse({ ...base, price: 1500.5 }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...base, durationMinutes: 0 }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...base, durationMinutes: 13 * 60 }).success).toBe(false);
  });

  it('transforme une description vide en null', () => {
    expect(serviceSchema.parse({ ...base, shortDescription: '   ' }).shortDescription).toBeNull();
  });
});

describe('serviceCategorySchema', () => {
  it('exige un nom', () => {
    expect(serviceCategorySchema.safeParse({ name: ' ' }).success).toBe(false);
    expect(serviceCategorySchema.parse({ name: 'Onglerie' })).toMatchObject({
      isPublic: true,
      description: null,
    });
  });
});

describe('slugify', () => {
  it('produit un identifiant sans accent', () => {
    expect(slugify('Coiffure enfants')).toBe('coiffure-enfants');
    expect(slugify('  Pose de gel — vernis semi-permanent ')).toBe(
      'pose-de-gel-vernis-semi-permanent',
    );
    expect(slugify('Épilation')).toBe('epilation');
  });
});
