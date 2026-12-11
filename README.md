# Caprice Beauty Management

Plateforme du salon Caprice Beauty : site public, espace réception, tableau de bord de la patronne,
réservations, prestations, produits, commandes, paiements et communication WhatsApp.

Conception détaillée : [`docs/`](docs/README.md).

## Structure

| Dossier               | Rôle                                              |
| --------------------- | ------------------------------------------------- |
| `apps/web`            | Next.js 16 : site public et interfaces de gestion |
| `apps/api`            | NestJS 12 : API REST, Prisma 7, PostgreSQL        |
| `packages/types`      | types partagés                                    |
| `packages/validation` | schémas Zod partagés (formulaires et API)         |
| `packages/config`     | configurations TypeScript et ESLint               |
| `docker/`             | PostgreSQL 17 de développement                    |

## Prérequis

- Node.js 24 (`nvm use`)
- pnpm 10.34 (`corepack enable`)
- Docker

## Démarrage

Copier `apps/api/.env.example` vers `apps/api/.env` et `apps/web/.env.example` vers `apps/web/.env`.
Pour les tests, copier aussi `apps/api/.env` vers `apps/api/.env.test` en remplaçant la base
`caprice` par `caprice_test`.

```bash
pnpm install
pnpm db:up          # PostgreSQL sur localhost:5433
pnpm db:deploy      # applique les migrations
pnpm dev            # web : http://localhost:3000 · api : http://localhost:4000/api/v1/health
```

## Commandes

| Commande                           | Effet                                               |
| ---------------------------------- | --------------------------------------------------- |
| `pnpm dev` / `dev:web` / `dev:api` | développement                                       |
| `pnpm check`                       | lint, typecheck, tests et build de tout le monorepo |
| `pnpm db:migrate`                  | crée et applique une migration (développement)      |
| `pnpm format`                      | formate le code (Prettier)                          |

Les tests d'intégration de l'API utilisent une vraie base (`caprice_test`). Il faut appliquer les migrations
sur cette base avant de lancer les tests :

```bash
pnpm --filter @caprice/api db:deploy:test
```
