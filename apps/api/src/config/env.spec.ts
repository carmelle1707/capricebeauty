import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const VALID_URL = 'postgresql://user:pass@localhost:5433/caprice';

describe('validateEnv', () => {
  it('applique les valeurs par défaut', () => {
    expect(validateEnv({ DATABASE_APP_URL: VALID_URL })).toEqual({
      NODE_ENV: 'development',
      API_PORT: 4000,
      DATABASE_APP_URL: VALID_URL,
    });
  });

  it('refuse de démarrer sans URL de base de données', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_APP_URL/);
  });

  it('refuse une URL qui n’est pas PostgreSQL', () => {
    expect(() => validateEnv({ DATABASE_APP_URL: 'mysql://localhost/db' })).toThrow(
      /DATABASE_APP_URL/,
    );
  });

  it('refuse un port invalide', () => {
    expect(() => validateEnv({ DATABASE_APP_URL: VALID_URL, API_PORT: '99999' })).toThrow(
      /API_PORT/,
    );
  });
});
