import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorBody } from '@caprice/types';
import type { Response } from 'express';

/** Codes par défaut lorsque l'exception ne fournit pas de code métier. */
const DEFAULT_CODES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Normalise toutes les erreurs au format `{ error: { code, message, details } }`.
 * Les erreurs inattendues ne divulguent jamais leur détail technique au client.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (!(exception instanceof HttpException)) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
      const body: ApiErrorBody = {
        error: { code: 'INTERNAL_ERROR', message: 'Une erreur interne est survenue.' },
      };
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
      return;
    }

    const status = exception.getStatus();
    const payload = exception.getResponse();
    const fallbackCode = DEFAULT_CODES[status] ?? 'ERROR';

    let code = fallbackCode;
    let message = exception.message;
    let details: unknown;

    if (isRecord(payload)) {
      if (typeof payload.code === 'string') code = payload.code;
      if (typeof payload.message === 'string') message = payload.message;
      if (payload.details !== undefined) details = payload.details;
    }

    const body: ApiErrorBody = {
      error: details === undefined ? { code, message } : { code, message, details },
    };
    response.status(status).json(body);
  }
}
