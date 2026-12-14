import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { API_PREFIX, configureApp } from './app.setup.js';
import type { Env } from './config/env.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<Env, true>);
  // Derrière le relais Next.js et l'hébergeur : nécessaire pour l'IP réelle (limitation de débit, audit).
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }));
  configureApp(app);

  const port = config.get('API_PORT', { infer: true });
  await app.listen(port);
  Logger.log(`API prête sur http://localhost:${port}/${API_PREFIX}`, 'Bootstrap');
}

void bootstrap();
