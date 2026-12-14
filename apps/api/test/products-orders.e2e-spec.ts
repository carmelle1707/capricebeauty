import type { INestApplication } from '@nestjs/common';
import type {
  ApiErrorBody,
  OrderRequestResultDto,
  OrderSummaryDto,
  ProductCategoryDto,
  ProductDto,
  PublicProductCategoryDto,
} from '@caprice/types';
import { salonClock } from '@caprice/validation';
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
const errorPaths = (body: unknown) =>
  ((body as ApiErrorBody).error.details as { path: string }[] | undefined)?.map((d) => d.path);

describe('Produits, stock et commandes du site (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;
  let owner: TestClient;

  async function visitor() {
    const client = new TestClient(app);
    client.captureCsrf(await client.get('/auth/csrf'));
    return client;
  }

  async function category(name = 'Soins capillaires') {
    const res = await owner.post('/product-categories', { name });
    expect(res.status).toBe(201);
    return res.body as ProductCategoryDto;
  }

  async function product(categoryId: string, extra: Record<string, unknown> = {}) {
    const res = await owner.post('/products', {
      categoryId,
      name: 'Huile nourrissante',
      price: 3500,
      costPrice: 2000,
      initialStock: 5,
      ...extra,
    });
    expect(res.status).toBe(201);
    return res.body as ProductDto;
  }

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
  });

  it('crée un produit avec son stock initial et le publie sans révéler le stock', async () => {
    const cat = await category();
    const created = await product(cat.id);
    expect(created).toMatchObject({ stockQuantity: 5, costPrice: 2000, available: true });

    const moves = await db.stockMovement.findMany();
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ type: 'INITIAL', quantity: 5, stockAfter: 5 });

    const pub = await new TestClient(app).get('/public/products').expect(200);
    const shop = pub.body as PublicProductCategoryDto[];
    expect(shop).toHaveLength(1);
    expect(shop[0]!.products[0]).toEqual({
      id: created.id,
      name: 'Huile nourrissante',
      slug: 'huile-nourrissante',
      description: null,
      price: 3500,
      available: true,
    });

    // Une catégorie vide ou masquée n'apparaît pas.
    await category('Accessoires');
    await owner.put(`/products/${created.id}`, {
      categoryId: cat.id,
      name: 'Huile nourrissante',
      price: 3500,
      isPublic: false,
    });
    const empty = await new TestClient(app).get('/public/products').expect(200);
    expect(empty.body).toEqual([]);
  });

  it('cache le prix d’achat à la réception, qui ne peut pas modifier le catalogue', async () => {
    const cat = await category();
    const created = await product(cat.id);
    const recep = await createUser(db, 'RECEPTIONIST');
    const client = await loggedIn(app, recep.email);

    const list = (await client.get('/products/catalog').expect(200)).body as ProductCategoryDto[];
    expect(list[0]!.products[0]!.costPrice).toBeNull();

    const edit = await client.put(`/products/${created.id}`, {
      categoryId: cat.id,
      name: 'Autre nom',
      price: 1,
    });
    expect(edit.status).toBe(403);

    // La réception peut en revanche saisir une entrée de stock.
    const entry = await client.post(`/products/${created.id}/stock-movements`, {
      type: 'PURCHASE',
      quantity: 10,
    });
    expect(entry.status).toBe(201);
    expect((entry.body as ProductDto).stockQuantity).toBe(15);
  });

  it('enregistre pertes et inventaires sans jamais passer sous zéro', async () => {
    const cat = await category();
    const created = await product(cat.id);

    const loss = await owner.post(`/products/${created.id}/stock-movements`, {
      type: 'LOSS',
      quantity: 9,
      reason: 'Flacons cassés',
    });
    expect(loss.status).toBe(409);
    expect(errorCode(loss.body)).toBe('INSUFFICIENT_STOCK');

    const count = await owner.post(`/products/${created.id}/stock-movements`, {
      type: 'ADJUSTMENT',
      quantity: 3,
      reason: 'Inventaire',
    });
    expect(count.status).toBe(201);
    expect((count.body as ProductDto).stockQuantity).toBe(3);

    const moves = await db.stockMovement.findMany({ orderBy: { createdAt: 'asc' } });
    expect(moves.map((m) => [m.type, m.quantity, m.stockAfter])).toEqual([
      ['INITIAL', 5, 5],
      ['ADJUSTMENT', -2, 3],
    ]);
    const audit = await db.auditLog.findMany({ where: { action: 'stock.adjusted' } });
    expect(audit).toHaveLength(1);
    expect(audit[0]!.reason).toBe('Inventaire');
  });

  it('enregistre une commande avec les prix du catalogue et prépare le message WhatsApp', async () => {
    await db.salonSettings.update({ where: { id: 1 }, data: { whatsappE164: '+2250700000000' } });
    const cat = await category();
    const huile = await product(cat.id);
    const brosse = await product(cat.id, {
      name: 'Brosse démêlante',
      price: 2500,
      trackStock: false,
    });

    const res = await (
      await visitor()
    ).post('/public/orders', {
      firstName: 'Awa',
      phone: '07 07 07 07 07',
      items: [
        { productId: huile.id, quantity: 2 },
        { productId: brosse.id, quantity: 1 },
      ],
    });
    expect(res.status).toBe(201);
    const body = res.body as OrderRequestResultDto;
    const year = salonClock(new Date(), 'Africa/Abidjan').date.slice(0, 4);
    expect(body).toMatchObject({ reference: `CMD-${year}-00001`, subtotal: 9500 });

    const text = decodeURIComponent(body.whatsappUrl!.split('text=')[1]!);
    expect(text).toContain('- 2 × Huile nourrissante : 7 000 FCFA');
    expect(text).toContain('Total articles : 9 500 FCFA');
    expect(text).toContain('Retrait au salon');

    const order = await db.order.findFirstOrThrow({ include: { items: true } });
    expect(order).toMatchObject({ status: 'PENDING', subtotal: 9500, deliveryFee: 0, total: 9500 });
    // Le stock n'est pas touché tant que le salon n'a pas confirmé.
    expect((await db.product.findUniqueOrThrow({ where: { id: huile.id } })).stockQuantity).toBe(5);
    expect(await db.notification.count({ where: { type: 'ORDER_REQUESTED' } })).toBe(1);
    expect(await db.whatsAppMessageLog.count({ where: { purpose: 'ORDER_REQUEST' } })).toBe(1);

    const list = (await owner.get('/orders').expect(200)).body as OrderSummaryDto[];
    expect(list).toHaveLength(1);
    expect(list[0]!.items.map((i) => [i.name, i.quantity, i.total])).toEqual([
      ['Huile nourrissante', 2, 7000],
      ['Brosse démêlante', 1, 2500],
    ]);
  });

  it('refuse une quantité indisponible, un produit retiré et la livraison non proposée', async () => {
    const cat = await category();
    const huile = await product(cat.id, { initialStock: 1 });
    const client = await visitor();
    const base = { firstName: 'Awa', phone: '07 07 07 07 07' };

    const tooMany = await client.post('/public/orders', {
      ...base,
      items: [{ productId: huile.id, quantity: 2 }],
    });
    expect(tooMany.status).toBe(409);
    expect(errorCode(tooMany.body)).toBe('OUT_OF_STOCK');
    expect((tooMany.body as ApiErrorBody).error.message).not.toContain('1');

    const unknown = await client.post('/public/orders', {
      ...base,
      items: [{ productId: '0195f0a0-0000-7000-8000-000000000009', quantity: 1 }],
    });
    expect(errorCode(unknown.body)).toBe('PRODUCT_UNAVAILABLE');

    const delivery = await client.post('/public/orders', {
      ...base,
      items: [{ productId: huile.id, quantity: 1 }],
      fulfillmentMethod: 'DELIVERY',
      deliveryAddress: 'Riviera 3, Cocody',
    });
    expect(delivery.status).toBe(400);
    expect(errorPaths(delivery.body)).toEqual(['fulfillmentMethod']);

    expect(await db.order.count()).toBe(0);
    expect(await db.customer.count()).toBe(0);
  });

  it('applique les frais de livraison saisis par le salon', async () => {
    await db.salonSettings.update({
      where: { id: 1 },
      data: { deliveryEnabled: true, defaultDeliveryFee: 1000 },
    });
    const cat = await category();
    const huile = await product(cat.id);
    const res = await (
      await visitor()
    ).post('/public/orders', {
      firstName: 'Awa',
      phone: '07 07 07 07 07',
      items: [{ productId: huile.id, quantity: 1 }],
      fulfillmentMethod: 'DELIVERY',
      deliveryAddress: 'Riviera 3, Cocody',
    });
    expect(res.status).toBe(201);
    const order = await db.order.findFirstOrThrow();
    expect(order).toMatchObject({
      deliveryFee: 1000,
      total: 4500,
      deliveryAddress: 'Riviera 3, Cocody',
    });
  });

  it('suit une commande : réservation, remise, encaissement, annulation', async () => {
    const cat = await category();
    const huile = await product(cat.id, { initialStock: 3 });
    const brosse = await product(cat.id, { name: 'Brosse', price: 2500, trackStock: false });
    const client = await visitor();
    const order = async (quantity: number, phone: string) => {
      await client
        .post('/public/orders', {
          firstName: 'Awa',
          phone,
          items: [
            { productId: huile.id, quantity },
            ...(quantity === 2 && phone.endsWith('07')
              ? [{ productId: brosse.id, quantity: 1 }]
              : []),
          ],
        })
        .expect(201);
      return db.order.findFirstOrThrow({
        where: { customer: { phoneE164: { endsWith: phone.slice(-2) } } },
      });
    };
    const a = await order(2, '07 07 07 07 07'); // 7 000 + 2 500
    const b = await order(2, '07 07 07 07 08');
    const recep = await loggedIn(app, (await createUser(db, 'RECEPTIONIST')).email);
    const cash = (
      await owner.post('/payment-methods', { label: 'Espèces', type: 'CASH' }).expect(201)
    ).body as { id: string };

    // Pas d'argent avant la confirmation.
    const early = await recep.post(`/orders/${a.id}/payments`, { methodId: cash.id, amount: 1000 });
    expect(errorCode(early.body)).toBe('ORDER_NOT_CONFIRMED');

    // Confirmation : 2 réservés sur 3 ; la seconde commande ne peut plus être servie.
    const confirmed = (await recep.post(`/orders/${a.id}/confirm`).expect(200))
      .body as OrderSummaryDto;
    expect(confirmed).toMatchObject({ status: 'CONFIRMED', amountPaid: 0 });
    expect(await db.product.findUniqueOrThrow({ where: { id: huile.id } })).toMatchObject({
      stockQuantity: 3,
      reservedQuantity: 2,
    });
    const short = await recep.post(`/orders/${b.id}/confirm`);
    expect(short.status).toBe(409);
    expect(errorCode(short.body)).toBe('INSUFFICIENT_STOCK');
    expect(errorCode((await recep.post(`/orders/${b.id}/ready`)).body)).toBe('INVALID_TRANSITION');
    // Le site et le comptoir ne vendent pas ce qui est réservé.
    const web = await client.post('/public/orders', {
      firstName: 'Fanta',
      phone: '07 07 07 07 09',
      items: [{ productId: huile.id, quantity: 2 }],
    });
    expect(errorCode(web.body)).toBe('OUT_OF_STOCK');
    const counter = await recep.post('/sales', {
      items: [{ type: 'PRODUCT', productId: huile.id, quantity: 2 }],
    });
    expect(errorCode(counter.body)).toBe('INSUFFICIENT_STOCK');
    expect((counter.body as ApiErrorBody).error.message).toContain('réservé');

    // Encaissement partiel, jamais au-delà du reste.
    await recep.post(`/orders/${a.id}/payments`, { methodId: cash.id, amount: 5000 }).expect(201);
    const over = await recep.post(`/orders/${a.id}/payments`, { methodId: cash.id, amount: 9999 });
    expect(over.status).toBe(400);
    expect(errorPaths(over.body)).toEqual(['amount']);
    const blocked = await recep.post(`/orders/${a.id}/cancel`, { reason: 'Cliente injoignable' });
    expect(errorCode(blocked.body)).toBe('ORDER_HAS_PAYMENTS');

    // Prête, puis remise : la réservation devient une sortie de stock.
    await recep.post(`/orders/${a.id}/ready`).expect(200);
    const done = (await recep.post(`/orders/${a.id}/complete`).expect(200)).body as OrderSummaryDto;
    expect(done).toMatchObject({ status: 'COMPLETED', amountPaid: 5000 });
    expect(done.settlementStatus).toBe('PARTIALLY_PAID');
    expect(await db.product.findUniqueOrThrow({ where: { id: huile.id } })).toMatchObject({
      stockQuantity: 1,
      reservedQuantity: 0,
    });
    const move = await db.stockMovement.findFirstOrThrow({ where: { orderId: a.id } });
    expect(move).toMatchObject({ type: 'ORDER', quantity: -2, stockAfter: 1 });

    // Remise mais pas réglée : reste dans les commandes à traiter jusqu'au solde.
    let open = (await recep.get('/orders').expect(200)).body as OrderSummaryDto[];
    expect(open.map((o) => o.id)).toContain(a.id);
    const last = (
      await recep.post(`/orders/${a.id}/payments`, { methodId: cash.id, amount: 4500 }).expect(201)
    ).body as { order: { number: string } | null };
    expect(last.order?.number).toBe(a.number);
    open = (await recep.get('/orders').expect(200)).body as OrderSummaryDto[];
    expect(open.map((o) => o.id)).toEqual([b.id]);

    // Annulation avec motif obligatoire.
    expect((await recep.post(`/orders/${b.id}/cancel`, {})).status).toBe(400);
    const cancelled = (
      await recep.post(`/orders/${b.id}/cancel`, { reason: 'Rupture de stock' }).expect(200)
    ).body as OrderSummaryDto;
    expect(cancelled).toMatchObject({
      status: 'CANCELLED',
      cancellationReason: 'Rupture de stock',
    });
    const history = (await recep.get('/orders?scope=done').expect(200)).body as OrderSummaryDto[];
    expect(history.map((o) => [o.reference, o.status, o.settlementStatus])).toEqual([
      [b.number, 'CANCELLED', 'UNPAID'],
      [a.number, 'COMPLETED', 'PAID'],
    ]);
    for (const action of ['order.confirmed', 'order.ready', 'order.completed', 'order.cancelled']) {
      expect(await db.auditLog.count({ where: { action } })).toBe(1);
    }
  });

  it('protège les routes de gestion', async () => {
    const admin = await createUser(db, 'SUPER_ADMIN');
    const client = await loggedIn(app, admin.email);
    expect((await client.get('/products/catalog')).status).toBe(403);
    expect((await client.get('/orders')).status).toBe(403);
    expect((await new TestClient(app).get('/orders')).status).toBe(401);
  });
});
