import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

loadEnv({ quiet: true });

/**
 * Configuration Prisma 7.
 * `DATABASE_URL` est la connexion du rôle propriétaire du schéma (migrations).
 * L'application, elle, se connecte avec `DATABASE_APP_URL` (rôle sans droits DDL).
 * L'URL est facultative pour `prisma generate`, obligatoire pour les migrations.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
