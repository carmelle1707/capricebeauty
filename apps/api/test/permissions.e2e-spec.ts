import type { INestApplication } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { ModulesContainer } from '@nestjs/core';
import type {
  ApiErrorBody,
  AuditLogDto,
  Paginated,
  PublicSettingsDto,
  SalonSettingsDto,
  UserSummary,
} from '@caprice/types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  ANY_PERMISSIONS,
  IS_AUTHENTICATED_ONLY,
  IS_PUBLIC,
  REQUIRED_PERMISSIONS,
} from '../src/common/decorators.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  createAdminDb,
  createTestApp,
  createUser,
  loggedIn,
  resetDb,
  TestClient,
} from './helpers.js';

const errorCode = (body: unknown) => (body as ApiErrorBody).error.code;
const REASON = { reason: 'Test automatisé' };

describe('Permissions et paramètres (intégration, base réelle)', () => {
  let app: INestApplication;
  let db: PrismaClient;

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
  });

  it('chaque route déclare explicitement son niveau d’accès', () => {
    const undeclared: string[] = [];
    let checked = 0;
    const accessKeys = [IS_PUBLIC, IS_AUTHENTICATED_ONLY, REQUIRED_PERMISSIONS, ANY_PERMISSIONS];

    for (const module of app.get(ModulesContainer).values()) {
      for (const wrapper of module.controllers.values()) {
        const controller = wrapper.metatype as (new (...args: never[]) => object) | null;
        if (!controller) continue;
        const proto = controller.prototype as Record<string, unknown>;
        for (const name of Object.getOwnPropertyNames(proto)) {
          const handler = proto[name];
          if (name === 'constructor' || typeof handler !== 'function') continue;
          if (Reflect.getMetadata(METHOD_METADATA, handler) === undefined) continue;
          checked += 1;
          const declared = accessKeys.some(
            (key) =>
              Reflect.getMetadata(key, handler) !== undefined ||
              Reflect.getMetadata(key, controller) !== undefined,
          );
          if (!declared) {
            undeclared.push(
              `${controller.name}.${name} (${String(Reflect.getMetadata(PATH_METADATA, handler))})`,
            );
          }
        }
      }
    }
    expect(undeclared).toEqual([]);
    // Garde-fou : le test doit réellement parcourir les routes (auth, comptes, paramètres, audit, santé).
    expect(checked).toBeGreaterThanOrEqual(25);
  });

  describe('visiteur anonyme', () => {
    it('n’accède qu’aux routes publiques', async () => {
      const client = new TestClient(app);
      for (const url of ['/settings', '/users', '/audit', '/auth/sessions']) {
        const res = await client.get(url);
        expect(res.status, url).toBe(401);
      }
    });

    it('lit les paramètres publics, sans règle interne', async () => {
      const res = await new TestClient(app).get('/public/settings').expect(200);
      const body = res.body as PublicSettingsDto & Record<string, unknown>;
      expect(body.salonName).toBe('Caprice Beauty');
      expect(body.currency).toBe('XOF');
      expect(body.timezone).toBe('Africa/Abidjan');
      expect(body.openingHours).toHaveLength(7);
      expect(body).not.toHaveProperty('receptionistMaxDiscountPercent');
      expect(body).not.toHaveProperty('receptionistCanVoidSameDay');
      expect(body).not.toHaveProperty('updatedAt');
    });

    it('n’hérite d’aucune donnée commerciale inventée', async () => {
      const res = await new TestClient(app).get('/public/settings').expect(200);
      const body = res.body as PublicSettingsDto;
      expect(body.phoneE164).toBeNull();
      expect(body.whatsappE164).toBeNull();
      expect(body.addressLine).toBeNull();
      expect(body.paymentMethods).toEqual([]);
      expect(body.openingHours.every((d) => d.openMinute === null && d.closeMinute === null)).toBe(
        true,
      );
    });
  });

  describe('réception', () => {
    it('lit les paramètres mais ne peut ni les modifier ni gérer les comptes', async () => {
      const user = await createUser(db, 'RECEPTIONIST');
      const client = await loggedIn(app, user.email);
      await client.get('/settings').expect(200);
      expect((await client.patch('/settings', { tagline: 'Essai' })).status).toBe(403);
      expect((await client.get('/users')).status).toBe(403);
      expect((await client.get('/audit')).status).toBe(403);
      const other = await createUser(db, 'RECEPTIONIST');
      expect((await client.post(`/users/${other.id}/disable`, REASON)).status).toBe(403);
    });
  });

  describe('direction', () => {
    it('modifie les paramètres, avec trace avant/après dans le journal', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const res = await client
        .patch('/settings', { whatsappE164: '07 07 07 07 07', receptionistMaxDiscountPercent: 10 })
        .expect(200);
      const body = res.body as SalonSettingsDto;
      expect(body.whatsappE164).toBe('+2250707070707');
      expect(body.receptionistMaxDiscountPercent).toBe(10);

      const log = await db.auditLog.findFirstOrThrow({ where: { action: 'settings.updated' } });
      expect(log.actorId).toBe(owner.id);
      expect(log.before).toEqual({ whatsappE164: null, receptionistMaxDiscountPercent: null });
      expect(log.after).toEqual({
        whatsappE164: '+2250707070707',
        receptionistMaxDiscountPercent: 10,
      });
      expect(log.requestId).toBeTruthy();
    });

    it('enregistre les horaires et refuse une semaine incohérente', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const week = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        isClosed: weekday === 7,
        isOnRequest: false,
        openMinute: weekday === 7 ? null : 9 * 60,
        closeMinute: weekday === 7 ? null : 19 * 60,
      }));
      await client.put('/settings/opening-hours', week).expect(200);

      const invalid = week.map((d) => (d.weekday === 1 ? { ...d, closeMinute: 8 * 60 } : d));
      const res = await client.put('/settings/opening-hours', invalid);
      expect(res.status).toBe(400);
      expect(errorCode(res.body)).toBe('VALIDATION_ERROR');

      const pub = await new TestClient(app).get('/public/settings').expect(200);
      expect((pub.body as PublicSettingsDto).openingHours[0]).toMatchObject({
        openMinute: 540,
        closeMinute: 1140,
      });
    });

    it('gère les jours de fermeture exceptionnelle', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const created = await client
        .post('/settings/closures', { date: '2099-01-01', reason: 'Nouvel an' })
        .expect(201);
      expect((await client.post('/settings/closures', { date: '2099-01-01' })).status).toBe(409);
      const { id } = created.body as { id: string };
      await client.delete(`/settings/closures/${id}`).expect(204);
      expect((await client.delete(`/settings/closures/${id}`)).status).toBe(404);
    });

    it('crée et désactive un compte de réception, et ses sessions tombent', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const reception = await createUser(db, 'RECEPTIONIST');
      const receptionClient = await loggedIn(app, reception.email);

      const res = await client.post(`/users/${reception.id}/disable`, REASON).expect(200);
      expect((res.body as UserSummary).isActive).toBe(false);
      await receptionClient.get('/auth/me').expect(401);

      const log = await db.auditLog.findFirstOrThrow({ where: { action: 'user.disabled' } });
      expect(log.reason).toBe(REASON.reason);
    });

    it('refuse les adresses e-mail en double', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const payload = { email: 'double@test.caprice', displayName: 'Double', role: 'RECEPTIONIST' };
      await client.post('/users', payload).expect(201);
      const res = await client.post('/users', { ...payload, email: 'DOUBLE@test.caprice' });
      expect(res.status).toBe(409);
      expect(errorCode(res.body)).toBe('EMAIL_TAKEN');
    });

    it('ne peut créer ni compte de direction ni compte technique via l’API', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      for (const role of ['OWNER', 'SUPER_ADMIN']) {
        const res = await client.post('/users', {
          email: `x-${role}@test.caprice`,
          displayName: 'X',
          role,
        });
        expect(res.status).toBe(400);
      }
    });

    it('ne gère ni son propre compte ni celui d’une autre direction', async () => {
      const owner = await createUser(db, 'OWNER');
      const owner2 = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      expect((await client.post(`/users/${owner.id}/disable`, REASON)).status).toBe(403);
      expect((await client.post(`/users/${owner2.id}/disable`, REASON)).status).toBe(403);
    });

    it('consulte le journal métier', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      await client.patch('/settings', { tagline: 'Essai' }).expect(200);
      const res = await client.get('/audit?entityType=SalonSettings').expect(200);
      const page = res.body as Paginated<AuditLogDto>;
      expect(page.data).toHaveLength(1);
      expect(page.data[0]!.actorName).toBe(owner.displayName);
    });
  });

  describe('administration technique', () => {
    it('n’a aucun accès aux données métier', async () => {
      const admin = await createUser(db, 'SUPER_ADMIN');
      const client = await loggedIn(app, admin.email);
      expect((await client.patch('/settings', { tagline: 'Essai' })).status).toBe(403);
      expect((await client.put('/settings/opening-hours', [])).status).toBe(403);
    });

    it('ne voit que le journal technique', async () => {
      const owner = await createUser(db, 'OWNER');
      const ownerClient = await loggedIn(app, owner.email);
      await ownerClient.patch('/settings', { tagline: 'Essai' }).expect(200);

      const admin = await createUser(db, 'SUPER_ADMIN');
      const client = await loggedIn(app, admin.email);
      const all = (await client.get('/audit').expect(200)).body as Paginated<AuditLogDto>;
      expect(all.data.length).toBeGreaterThan(0);
      expect(all.data.every((l) => ['User', 'Session', 'System'].includes(l.entityType))).toBe(
        true,
      );

      const business = (await client.get('/audit?entityType=SalonSettings').expect(200))
        .body as Paginated<AuditLogDto>;
      expect(business.data).toEqual([]);
    });

    it('peut désactiver un compte de direction, mais ni le réactiver ni le réinitialiser', async () => {
      const owner = await createUser(db, 'OWNER');
      const admin = await createUser(db, 'SUPER_ADMIN');
      const client = await loggedIn(app, admin.email);

      await client.post(`/users/${owner.id}/disable`, REASON).expect(200);
      expect((await client.post(`/users/${owner.id}/enable`, REASON)).status).toBe(403);
      expect((await client.post(`/users/${owner.id}/reset-password`)).status).toBe(403);
      expect((await client.patch(`/users/${owner.id}`, { displayName: 'Autre' })).status).toBe(403);
    });

    it('gère les comptes de réception', async () => {
      const admin = await createUser(db, 'SUPER_ADMIN');
      const reception = await createUser(db, 'RECEPTIONIST');
      const client = await loggedIn(app, admin.email);
      await client.post(`/users/${reception.id}/reset-password`).expect(200);
      await client.post(`/users/${reception.id}/sessions/revoke`, REASON).expect(200);
    });
  });

  it('interdit au rôle applicatif de modifier ou supprimer le journal d’audit', async () => {
    const owner = await createUser(db, 'OWNER');
    await loggedIn(app, owner.email);
    const prisma = app.get(PrismaService);
    await expect(
      prisma.$executeRawUnsafe(`UPDATE audit_logs SET action = 'falsifié'`),
    ).rejects.toThrow(/permission denied/i);
    await expect(prisma.$executeRawUnsafe('DELETE FROM audit_logs')).rejects.toThrow(
      /permission denied/i,
    );
  });
});
