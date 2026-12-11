import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Env } from '../../config/env.js';

interface AccessPayload {
  sub: string;
  sid: string;
}

const ISSUER = 'caprice-api';
const AUDIENCE = 'caprice';

@Injectable()
export class TokenService {
  private readonly secret: string;
  private readonly ttlSeconds: number;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    this.secret = config.get('JWT_ACCESS_SECRET', { infer: true });
    this.ttlSeconds = config.get('ACCESS_TOKEN_TTL_MINUTES', { infer: true }) * 60;
  }

  get accessTtlSeconds(): number {
    return this.ttlSeconds;
  }

  signAccess(userId: string, sessionId: string): Promise<string> {
    const payload: AccessPayload = { sub: userId, sid: sessionId };
    return this.jwt.signAsync(payload, {
      secret: this.secret,
      algorithm: 'HS256',
      expiresIn: this.ttlSeconds,
      issuer: ISSUER,
      audience: AUDIENCE,
    });
  }

  /** Renvoie la charge utile d'un jeton valide, ou `null` (expiré, falsifié, mal formé). */
  async verifyAccess(token: string): Promise<AccessPayload | null> {
    try {
      const payload = await this.jwt.verifyAsync<Partial<AccessPayload>>(token, {
        secret: this.secret,
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: AUDIENCE,
      });
      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null;
      return { sub: payload.sub, sid: payload.sid };
    } catch {
      return null;
    }
  }
}
