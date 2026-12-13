import type { INestApplication } from '@nestjs/common';
import type {
  ApiErrorBody,
  PublicServiceCategoryDto,
  ServiceCategoryDto,
  ServiceDto,
} from '@caprice/types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import {
  createAdminDb,
  createTestApp,
  createUser,
  loggedIn,
  resetDb,
  TestClient,
} from './helpers.js';

const errorCode = (body: unknown) => (body as ApiErrorBody).error.code;

describe('Catalogue des prestations (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;
  let owner: TestClient;
  let tresses: ServiceCategoryDto;

  const knotless = () => ({
    categoryId: tresses.id,
    name: 'Knotless',
    shortDescription: 'Tresses sans nœud',
    priceType: 'FROM',
    price: 15000,
    priceMax: null,
    durationMinutes: 240,
  });

  beforeAll(async () => {
    db = createAdminDb();
    app = await createTestApp();
  });

  afterAll(async () => {
    await app?.close();
    await db?.$disconnect();
  });

  beforeEach(async () => {
    await resetDb(db);
    const user = await createUser(db, 'OWNER');
    owner = await loggedIn(app, user.email);
    const catalog = (await owner.get('/services/catalog')).body as ServiceCategoryDto[];
    tresses = catalog.find((c) => c.slug === 'tresses-afro')!;
  });

  it('pose les quatre familles des maquettes, sans prestation ni tarif', async () => {
    const res = await new TestClient(app).get('/public/services');
    expect(res.status).toBe(200);
    const catalog = res.body as PublicServiceCategoryDto[];
    expect(catalog.map((c) => c.slug)).toEqual([
      'tresses-afro',
      'perruques',
      'onglerie',
      'coiffure-enfants',
    ]);
    expect(catalog.every((c) => c.services.length === 0 && c.description === null)).toBe(true);
  });

  it('la direction crée une prestation, publiée sur le site et tracée', async () => {
    const res = await owner.post('/services', knotless());
    expect(res.status).toBe(201);
    const created = res.body as ServiceDto;
    expect(created).toMatchObject({ slug: 'knotless', price: 15000, isPublic: true });

    const pub = (await new TestClient(app).get('/public/services'))
      .body as PublicServiceCategoryDto[];
    const services = pub.find((c) => c.slug === 'tresses-afro')!.services;
    expect(services).toHaveLength(1);
    // Le site ne reçoit pas les champs internes.
    expect(services[0]).not.toHaveProperty('isPublic');
    expect(services[0]).not.toHaveProperty('categoryId');

    const audit = await db.auditLog.findMany({ where: { entityId: created.id } });
    expect(audit.map((a) => a.action)).toEqual(['service.created']);
  });

  it('une modification de tarif garde l’avant et l’après dans le journal', async () => {
    const created = (await owner.post('/services', knotless())).body as ServiceDto;
    const res = await owner.put(`/services/${created.id}`, { ...knotless(), price: 18000 });
    expect(res.status).toBe(200);
    expect((res.body as ServiceDto).slug).toBe('knotless');
    const entry = await db.auditLog.findFirst({
      where: { entityId: created.id, action: 'service.updated' },
    });
    expect(entry?.before).toMatchObject({ price: 15000 });
    expect(entry?.after).toMatchObject({ price: 18000 });
  });

  it('une prestation masquée ou archivée disparaît du site, pas de la gestion', async () => {
    const a = (await owner.post('/services', knotless())).body as ServiceDto;
    const b = (await owner.post('/services', { ...knotless(), name: 'Knotless' }))
      .body as ServiceDto;
    expect(b.slug).toBe('knotless-2');
    await owner.put(`/services/${a.id}`, { ...knotless(), isPublic: false });
    await owner.put(`/services/${b.id}`, { ...knotless(), isActive: false });

    const pub = (await new TestClient(app).get('/public/services'))
      .body as PublicServiceCategoryDto[];
    expect(pub.find((c) => c.slug === 'tresses-afro')!.services).toHaveLength(0);
    const all = (await owner.get('/services/catalog')).body as ServiceCategoryDto[];
    expect(all.find((c) => c.slug === 'tresses-afro')!.services).toHaveLength(2);
  });

  it('une famille masquée disparaît du site avec ses prestations', async () => {
    await owner.post('/services', knotless());
    const res = await owner.put(`/service-categories/${tresses.id}`, {
      name: 'Tresses',
      description: null,
      position: 10,
      isPublic: false,
    });
    expect(res.status).toBe(200);
    expect((res.body as ServiceCategoryDto).slug).toBe('tresses-afro');
    const pub = (await new TestClient(app).get('/public/services'))
      .body as PublicServiceCategoryDto[];
    expect(pub.map((c) => c.slug)).not.toContain('tresses-afro');
  });

  it('refuse un tarif incohérent', async () => {
    const range = await owner.post('/services', { ...knotless(), priceType: 'RANGE' });
    expect(range.status).toBe(400);
    expect(errorCode(range.body)).toBe('VALIDATION_ERROR');
    const quote = await owner.post('/services', { ...knotless(), priceType: 'ON_QUOTE' });
    expect(quote.status).toBe(400);
    const decimal = await owner.post('/services', { ...knotless(), price: 1500.5 });
    expect(decimal.status).toBe(400);
  });

  it('refuse une famille inconnue', async () => {
    const res = await owner.post('/services', {
      ...knotless(),
      categoryId: '01938f4e-7b2a-7c3d-8e9f-0a1b2c3d4e5f',
    });
    expect(res.status).toBe(409);
    expect(errorCode(res.body)).toBe('CATEGORY_NOT_FOUND');
  });

  it('la réception consulte le catalogue sans pouvoir le modifier', async () => {
    const user = await createUser(db, 'RECEPTIONIST');
    const reception = await loggedIn(app, user.email);
    expect((await reception.get('/services/catalog')).status).toBe(200);
    expect((await reception.post('/services', knotless())).status).toBe(403);
    expect(
      (await reception.put(`/service-categories/${tresses.id}`, { name: 'Autre nom' })).status,
    ).toBe(403);
  });

  it('l’administration technique et les visiteurs n’accèdent pas à la gestion', async () => {
    const user = await createUser(db, 'SUPER_ADMIN');
    const admin = await loggedIn(app, user.email);
    expect((await admin.get('/services/catalog')).status).toBe(403);
    expect((await admin.post('/service-categories', { name: 'Soins' })).status).toBe(403);
    const anonymous = new TestClient(app);
    expect((await anonymous.get('/services/catalog')).status).toBe(401);
  });

  it('crée une nouvelle famille avec une adresse lisible', async () => {
    const res = await owner.post('/service-categories', { name: 'Soins du visage' });
    expect(res.status).toBe(201);
    expect(res.body as ServiceCategoryDto).toMatchObject({
      slug: 'soins-du-visage',
      isPublic: true,
      services: [],
    });
  });
});
