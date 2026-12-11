import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/http-exception.filter.js';

export const API_PREFIX = 'api/v1';

/** Configuration partagée par le démarrage réel et les tests d'intégration. */
export function configureApp(app: INestApplication): void {
  app.use(helmet());
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();
}
