import 'reflect-metadata';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { ApiErrorBody, HealthResponse, ReadinessResponse } from '@caprice/types';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('Health (intégration, base réelle)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer() as Server);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('GET /api/v1/health répond ok', async () => {
    const res = await http().get('/api/v1/health').expect(200);
    const body = res.body as HealthResponse;
    expect(body.status).toBe('ok');
    expect(typeof body.uptimeSeconds).toBe('number');
  });

  it('GET /api/v1/health/ready confirme la connexion à PostgreSQL', async () => {
    const res = await http().get('/api/v1/health/ready').expect(200);
    expect(res.body as ReadinessResponse).toEqual({ status: 'ok', database: 'up' });
  });

  it('applique les en-têtes de sécurité (helmet)', async () => {
    const res = await http().get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('renvoie les erreurs au format uniforme', async () => {
    const res = await http().get('/api/v1/route-inexistante').expect(404);
    const body = res.body as ApiErrorBody;
    expect(body.error.code).toBe('NOT_FOUND');
    expect(typeof body.error.message).toBe('string');
  });
});
