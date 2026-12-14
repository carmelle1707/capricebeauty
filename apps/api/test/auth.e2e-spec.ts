import type { INestApplication } from '@nestjs/common';
import {
  AUTH_COOKIES,
  type ApiErrorBody,
  type PasswordResetIssued,
  type SessionUser,
} from '@caprice/types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import {
  cookieValue,
  createAdminDb,
  createTestApp,
  createUser,
  loggedIn,
  PASSWORD,
  readSetCookies,
  resetDb,
  TestClient,
} from './helpers.js';

const errorCode = (body: unknown) => (body as ApiErrorBody).error.code;

describe('Authentification (intégration, base réelle)', () => {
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

  describe('connexion', () => {
    it('ouvre une session et pose des cookies sécurisés', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = new TestClient(app);
      const res = await client.login(owner.email.toUpperCase());

      expect(res.status).toBe(200);
      const body = res.body as SessionUser & { passwordHash?: string };
      expect(body).toMatchObject({ id: owner.id, role: 'OWNER', mustChangePassword: false });
      expect(body.permissions).toContain('reports:read');
      expect(body.passwordHash).toBeUndefined();

      const cookies = readSetCookies(res);
      for (const name of [AUTH_COOKIES.access, AUTH_COOKIES.refresh, AUTH_COOKIES.session]) {
        expect(cookies[name]).toMatch(/HttpOnly/i);
        expect(cookies[name]).toMatch(/SameSite=Lax/i);
      }
      expect(cookies[AUTH_COOKIES.refresh]).toMatch(/Path=\/api\/v1\/auth/);
      expect(cookies[AUTH_COOKIES.csrf]).not.toMatch(/HttpOnly/i);

      const me = await client.get('/auth/me').expect(200);
      expect((me.body as SessionUser).email).toBe(owner.email);

      const audit = await db.auditLog.findFirst({
        where: { action: 'auth.login', actorId: owner.id },
      });
      expect(audit).not.toBeNull();
    });

    it('« Se souvenir de moi » : cookies persistants si coché, de session sinon', async () => {
      const owner = await createUser(db, 'OWNER');

      const remembered = await new TestClient(app).agent
        .post('/api/v1/auth/login')
        .send({ email: owner.email, password: PASSWORD, rememberMe: true })
        .expect(200);
      expect(readSetCookies(remembered)[AUTH_COOKIES.refresh]).toMatch(/Expires=/);

      const client = new TestClient(app);
      const res = await client.agent
        .post('/api/v1/auth/login')
        .send({ email: owner.email, password: PASSWORD, rememberMe: false })
        .expect(200);
      client.captureCsrf(res);
      const cookies = readSetCookies(res);
      for (const name of Object.values(AUTH_COOKIES)) {
        expect(cookies[name]).not.toMatch(/Expires=|Max-Age=/i);
      }
      const session = await db.session.findFirstOrThrow({
        where: { userId: owner.id, persistent: false },
      });
      const hours = (session.expiresAt.getTime() - Date.now()) / 3_600_000;
      expect(hours).toBeGreaterThan(11.9);
      expect(hours).toBeLessThanOrEqual(12);

      // Le renouvellement garde le choix : toujours des cookies de session.
      const refreshed = await client.post('/auth/refresh').expect(204);
      expect(readSetCookies(refreshed)[AUTH_COOKIES.refresh]).not.toMatch(/Expires=/);
      await client.get('/auth/me').expect(200);
    });

    it('renvoie la même erreur pour un mauvais mot de passe et un compte inconnu', async () => {
      const owner = await createUser(db, 'OWNER');
      const wrong = await new TestClient(app).login(owner.email, 'mauvais mot de passe');
      const unknown = await new TestClient(app).login('personne@test.caprice');
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body).toEqual(unknown.body);
      expect(errorCode(wrong.body)).toBe('INVALID_CREDENTIALS');
    });

    it('refuse un compte désactivé sans le révéler', async () => {
      const user = await createUser(db, 'RECEPTIONIST', { isActive: false });
      const res = await new TestClient(app).login(user.email);
      expect(res.status).toBe(401);
      expect(errorCode(res.body)).toBe('INVALID_CREDENTIALS');
    });

    it('verrouille le compte après 5 échecs, même avec le bon mot de passe ensuite', async () => {
      const user = await createUser(db, 'RECEPTIONIST');
      const client = new TestClient(app);
      for (let i = 0; i < 5; i++) {
        expect((await client.login(user.email, 'mauvais mot de passe')).status).toBe(401);
      }
      const locked = await client.login(user.email);
      expect(locked.status).toBe(429);
      expect(errorCode(locked.body)).toBe('TOO_MANY_ATTEMPTS');

      const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
      expect(row.failedLoginCount).toBe(5);
      expect(row.lockedUntil!.getTime()).toBeGreaterThan(Date.now());
    });

    it('remet le compteur d’échecs à zéro après une connexion réussie', async () => {
      const user = await createUser(db, 'RECEPTIONIST');
      const client = new TestClient(app);
      await client.login(user.email, 'mauvais mot de passe');
      expect((await client.login(user.email)).status).toBe(200);
      const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
      expect(row.failedLoginCount).toBe(0);
    });

    it('valide le format des données envoyées', async () => {
      const res = await new TestClient(app).login('pas-un-email', '');
      expect(res.status).toBe(400);
      expect(errorCode(res.body)).toBe('VALIDATION_ERROR');
    });
  });

  describe('session', () => {
    it('exige une connexion pour /auth/me', async () => {
      const res = await new TestClient(app).get('/auth/me').expect(401);
      expect(errorCode(res.body)).toBe('UNAUTHENTICATED');
    });

    it('refuse un jeton d’accès falsifié', async () => {
      const res = await new TestClient(app)
        .get('/auth/me')
        .set('Cookie', `${AUTH_COOKIES.access}=eyJhbGciOiJIUzI1NiJ9.e30.signature-invalide`);
      expect(res.status).toBe(401);
    });

    it('fait tourner le jeton de rafraîchissement', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const first = await db.session.findFirstOrThrow({ where: { userId: owner.id } });

      const res = await client.post('/auth/refresh').expect(204);
      expect(readSetCookies(res)[AUTH_COOKIES.refresh]).toBeDefined();

      const sessions = await db.session.findMany({
        where: { userId: owner.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(sessions).toHaveLength(2);
      expect(sessions[0]!.revokedReason).toBe('rotated');
      expect(sessions[1]!.familyId).toBe(first.familyId);
      expect(sessions[1]!.revokedAt).toBeNull();
      await client.get('/auth/me').expect(200);
    });

    it('révoque toute la famille si un ancien jeton est réutilisé (vol probable)', async () => {
      const owner = await createUser(db, 'OWNER');
      const legit = new TestClient(app);
      const login = await legit.login(owner.email);
      const stolenRefresh = cookieValue(readSetCookies(login)[AUTH_COOKIES.refresh])!;

      // Le navigateur légitime fait tourner le jeton…
      await legit.post('/auth/refresh').expect(204);
      // … puis le délai de grâce s'écoule.
      await db.session.updateMany({
        where: { userId: owner.id, revokedReason: 'rotated' },
        data: { revokedAt: new Date(Date.now() - 60_000) },
      });

      // Un tiers rejoue l'ancien jeton (hors navigateur : il maîtrise cookies et en-têtes).
      const replay = await new TestClient(app).agent
        .post('/api/v1/auth/refresh')
        .set('Cookie', `${AUTH_COOKIES.refresh}=${stolenRefresh}; ${AUTH_COOKIES.csrf}=x`)
        .set('x-csrf-token', 'x');
      expect(replay.status).toBe(401);
      await legit.get('/auth/me').expect(401);

      const active = await db.session.count({ where: { userId: owner.id, revokedAt: null } });
      expect(active).toBe(0);
      const alert = await db.auditLog.findFirst({
        where: { action: 'auth.refresh_reuse_detected' },
      });
      expect(alert).not.toBeNull();
    });

    it('déconnecte et invalide immédiatement la session', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const res = await client.post('/auth/logout').expect(204);
      expect(readSetCookies(res)[AUTH_COOKIES.access]).toMatch(/Expires=Thu, 01 Jan 1970/);

      const session = await db.session.findFirstOrThrow({ where: { userId: owner.id } });
      expect(session.revokedReason).toBe('logout');
      await client.get('/auth/me').expect(401);
    });

    it('coupe l’accès dès qu’un compte est désactivé', async () => {
      const user = await createUser(db, 'RECEPTIONIST');
      const client = await loggedIn(app, user.email);
      await db.user.update({ where: { id: user.id }, data: { isActive: false } });
      await client.get('/auth/me').expect(401);
    });
  });

  describe('protection CSRF', () => {
    it('refuse une requête modifiante sans en-tête CSRF', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const res = await client.agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword: 'une toute nouvelle phrase' });
      expect(res.status).toBe(403);
      expect(errorCode(res.body)).toBe('CSRF_INVALID');
    });

    it('refuse un en-tête CSRF qui ne correspond pas au cookie', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const res = await client.agent
        .post('/api/v1/auth/logout')
        .set('x-csrf-token', 'valeur-forgee');
      expect(res.status).toBe(403);
    });
  });

  describe('mots de passe', () => {
    it('impose le changement de mot de passe avant tout accès métier', async () => {
      const owner = await createUser(db, 'OWNER', { mustChangePassword: true });
      const client = await loggedIn(app, owner.email);

      const blocked = await client.get('/settings');
      expect(blocked.status).toBe(403);
      expect(errorCode(blocked.body)).toBe('PASSWORD_CHANGE_REQUIRED');
      await client.get('/auth/me').expect(200);

      await client
        .post('/auth/change-password', {
          currentPassword: PASSWORD,
          newPassword: 'une toute nouvelle phrase',
        })
        .expect(204);
      await client.get('/settings').expect(200);
    });

    it('ferme les autres sessions après un changement de mot de passe', async () => {
      const owner = await createUser(db, 'OWNER');
      const other = await loggedIn(app, owner.email);
      const current = await loggedIn(app, owner.email);
      await current
        .post('/auth/change-password', {
          currentPassword: PASSWORD,
          newPassword: 'une toute nouvelle phrase',
        })
        .expect(204);
      await other.get('/auth/me').expect(401);
      await current.get('/auth/me').expect(200);
    });

    it('refuse un mot de passe actuel incorrect ou contenant l’identifiant', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const wrong = await client.post('/auth/change-password', {
        currentPassword: 'pas le bon mot de passe',
        newPassword: 'une toute nouvelle phrase',
      });
      expect(wrong.status).toBe(400);

      const local = owner.email.split('@')[0]!;
      const containsId = await client.post('/auth/change-password', {
        currentPassword: PASSWORD,
        newPassword: `ma phrase ${local} secrète`,
      });
      expect(containsId.status).toBe(400);
    });

    it('active un compte de réception par lien à usage unique', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      const created = await client
        .post('/users', {
          email: 'nouvelle@test.caprice',
          displayName: 'Nouvelle',
          role: 'RECEPTIONIST',
        })
        .expect(201);
      const { passwordSetup } = created.body as { passwordSetup: PasswordResetIssued };
      // Lien transmis par WhatsApp : valable 24 h par défaut.
      const validityHours = (new Date(passwordSetup.expiresAt).getTime() - Date.now()) / 3_600_000;
      expect(validityHours).toBeGreaterThan(23.9);
      expect(validityHours).toBeLessThanOrEqual(24);

      // Avant activation : aucun mot de passe connu ne permet de se connecter.
      expect((await new TestClient(app).login('nouvelle@test.caprice')).status).toBe(401);

      await new TestClient(app)
        .post('/auth/password-reset/confirm', {
          token: passwordSetup.token,
          newPassword: 'ma phrase de réception',
        })
        .expect(204);
      const login = await new TestClient(app).login(
        'nouvelle@test.caprice',
        'ma phrase de réception',
      );
      expect(login.status).toBe(200);
      expect((login.body as SessionUser).mustChangePassword).toBe(false);

      const reuse = await new TestClient(app).post('/auth/password-reset/confirm', {
        token: passwordSetup.token,
        newPassword: 'encore une autre phrase',
      });
      expect(reuse.status).toBe(400);
      expect(errorCode(reuse.body)).toBe('RESET_TOKEN_INVALID');

      const stored = await db.passwordResetToken.findFirstOrThrow();
      expect(stored.tokenHash).not.toBe(passwordSetup.token);
      expect(stored.issuedById).toBe(owner.id);
    });

    it('ne stocke jamais de secret dans le journal d’audit', async () => {
      const owner = await createUser(db, 'OWNER');
      const client = await loggedIn(app, owner.email);
      await client.post('/users', {
        email: 'audit@test.caprice',
        displayName: 'Audit',
        role: 'RECEPTIONIST',
      });
      const logs = await db.auditLog.findMany();
      const serialized = JSON.stringify(logs);
      expect(serialized).not.toMatch(/passwordHash|tokenHash|\$argon2/);
    });
  });
});
