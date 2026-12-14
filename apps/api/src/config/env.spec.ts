import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const BASE = {
  DATABASE_APP_URL: 'postgresql://user:pass@localhost:5433/caprice',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('applique les valeurs par défaut', () => {
    expect(validateEnv(BASE)).toEqual({
      ...BASE,
      NODE_ENV: 'development',
      API_PORT: 4000,
      ACCESS_TOKEN_TTL_MINUTES: 15,
      REFRESH_TOKEN_TTL_DAYS: 14,
      PASSWORD_LINK_TTL_HOURS: 24,
      LOGIN_RATE_LIMIT: 10,
      GLOBAL_RATE_LIMIT: 300,
      PUBLIC_FORM_RATE_LIMIT: 5,
      COOKIE_SECURE: false,
      TRUST_PROXY_HOPS: 1,
    });
  });

  it('lit le nombre de relais de confiance et refuse une valeur aberrante', () => {
    expect(validateEnv({ ...BASE, TRUST_PROXY_HOPS: '2' }).TRUST_PROXY_HOPS).toBe(2);
    expect(() => validateEnv({ ...BASE, TRUST_PROXY_HOPS: '-1' })).toThrow(/TRUST_PROXY_HOPS/);
  });

  it('refuse de démarrer sans URL de base de données', () => {
    expect(() => validateEnv({ JWT_ACCESS_SECRET: BASE.JWT_ACCESS_SECRET })).toThrow(
      /DATABASE_APP_URL/,
    );
  });

  it('refuse une URL qui n’est pas PostgreSQL', () => {
    expect(() => validateEnv({ ...BASE, DATABASE_APP_URL: 'mysql://localhost/db' })).toThrow(
      /DATABASE_APP_URL/,
    );
  });

  it('refuse un secret JWT trop court', () => {
    expect(() => validateEnv({ ...BASE, JWT_ACCESS_SECRET: 'court' })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('refuse un port invalide', () => {
    expect(() => validateEnv({ ...BASE, API_PORT: '99999' })).toThrow(/API_PORT/);
  });

  it('active les cookies Secure par défaut en production', () => {
    expect(validateEnv({ ...BASE, NODE_ENV: 'production' }).COOKIE_SECURE).toBe(true);
  });

  it('interdit de désactiver les cookies Secure en production', () => {
    expect(() => validateEnv({ ...BASE, NODE_ENV: 'production', COOKIE_SECURE: 'false' })).toThrow(
      /COOKIE_SECURE/,
    );
  });
});
