import 'reflect-metadata';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import { AUTH_COOKIES, CSRF_HEADER, type Role } from '@caprice/types';
import argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

export const PASSWORD = 'une phrase de passe solide';

/** Client propriétaire du schéma : réservé à la préparation et au nettoyage des tests. */
export function createAdminDb(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url?.includes('caprice_test')) {
    throw new Error('Les tests d’intégration exigent DATABASE_URL vers la base caprice_test.');
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

/** Remet la base de test dans l'état d'une installation neuve. */
export async function resetDb(db: PrismaClient): Promise<void> {
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE audit_logs, password_reset_tokens, sessions, closure_days, users RESTART IDENTITY CASCADE',
  );
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE whatsapp_messages, notifications, appointments, customers, employees, document_sequences RESTART IDENTITY CASCADE',
  );
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE stock_movements, order_items, orders, products, product_categories RESTART IDENTITY CASCADE',
  );
  await db.$executeRawUnsafe('TRUNCATE TABLE payment_methods RESTART IDENTITY CASCADE');
  await db.$executeRawUnsafe('DELETE FROM salon_settings');
  await db.$executeRawUnsafe(
    `INSERT INTO salon_settings ("id", "salonName", "updatedAt") VALUES (1, 'Caprice Beauty', now())`,
  );
  await db.$executeRawUnsafe(
    `UPDATE opening_hours SET "isClosed" = false, "isOnRequest" = false, "openMinute" = NULL, "closeMinute" = NULL`,
  );
  // Catalogue : les quatre familles posées par la migration, sans aucune prestation.
  await db.$executeRawUnsafe('TRUNCATE TABLE service_categories RESTART IDENTITY CASCADE');
  await db.$executeRawUnsafe(
    `INSERT INTO service_categories ("id", "name", "slug", "position", "updatedAt") VALUES
      (gen_random_uuid(), 'Tresses afro', 'tresses-afro', 10, now()),
      (gen_random_uuid(), 'Perruques', 'perruques', 20, now()),
      (gen_random_uuid(), 'Onglerie', 'onglerie', 30, now()),
      (gen_random_uuid(), 'Coiffure enfants', 'coiffure-enfants', 40, now())`,
  );
}

let counter = 0;

export async function createUser(
  db: PrismaClient,
  role: Role,
  options: { mustChangePassword?: boolean; isActive?: boolean; password?: string } = {},
) {
  counter += 1;
  return db.user.create({
    data: {
      email: `${role.toLowerCase()}${counter}@test.caprice`,
      displayName: `${role} ${counter}`,
      role,
      passwordHash: await argon2.hash(options.password ?? PASSWORD, { type: argon2.argon2id }),
      mustChangePassword: options.mustChangePassword ?? false,
      isActive: options.isActive ?? true,
    },
  });
}

export function readSetCookies(res: request.Response): Record<string, string> {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookies: Record<string, string> = {};
  for (const line of raw ?? []) {
    const name = line.slice(0, line.indexOf('='));
    cookies[name] = line;
  }
  return cookies;
}

export function cookieValue(setCookieLine: string | undefined): string | undefined {
  if (!setCookieLine) return undefined;
  const value = setCookieLine.slice(setCookieLine.indexOf('=') + 1, setCookieLine.indexOf(';'));
  return decodeURIComponent(value);
}

/**
 * Navigateur simulé : conserve les cookies (agent supertest) et renvoie
 * automatiquement l'en-tête CSRF sur les requêtes qui modifient des données.
 */
export class TestClient {
  readonly agent: ReturnType<typeof request.agent>;
  csrf: string | undefined;

  constructor(app: INestApplication) {
    this.agent = request.agent(app.getHttpServer() as Server);
  }

  async login(email: string, password = PASSWORD) {
    const res = await this.agent.post('/api/v1/auth/login').send({ email, password });
    this.captureCsrf(res);
    return res;
  }

  captureCsrf(res: request.Response): void {
    const csrf = cookieValue(readSetCookies(res)[AUTH_COOKIES.csrf]);
    if (csrf) this.csrf = csrf;
  }

  get(url: string) {
    return this.agent.get(`/api/v1${url}`);
  }

  private withCsrf(test: request.Test) {
    return this.csrf ? test.set(CSRF_HEADER, this.csrf) : test;
  }

  post(url: string, body?: object) {
    return this.withCsrf(this.agent.post(`/api/v1${url}`)).send(body);
  }

  patch(url: string, body?: object) {
    return this.withCsrf(this.agent.patch(`/api/v1${url}`)).send(body);
  }

  put(url: string, body?: unknown) {
    return this.withCsrf(this.agent.put(`/api/v1${url}`)).send(body as object);
  }

  delete(url: string) {
    return this.withCsrf(this.agent.delete(`/api/v1${url}`));
  }
}

export async function loggedIn(app: INestApplication, email: string): Promise<TestClient> {
  const client = new TestClient(app);
  const res = await client.login(email);
  if (res.status !== 200) throw new Error(`Connexion de test impossible (${res.status})`);
  return client;
}
