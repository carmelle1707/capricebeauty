import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AuthUser } from './auth-user.js';

export interface RequestContext {
  requestId: string;
  ipAddress: string | null;
  userAgent: string | null;
  user: AuthUser | null;
}

const storage = new AsyncLocalStorage<RequestContext>();

/** Contexte de la requête en cours (identifiant, IP, utilisateur), pour l'audit. */
export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

export function runWithContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn);
}

/** Middleware Express : ouvre un contexte par requête. */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const headerId = req.header('x-request-id');
  const requestId = headerId && /^[\w-]{8,64}$/.test(headerId) ? headerId : randomUUID();
  res.setHeader('x-request-id', requestId);
  storage.run(
    {
      requestId,
      ipAddress: req.ip ?? null,
      userAgent: req.header('user-agent')?.slice(0, 300) ?? null,
      user: null,
    },
    next,
  );
}
