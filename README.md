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

Copier `apps/api/.env.example` vers `apps/api/.env` et `apps/web/.env.example` vers `apps/web/.env`,
puis renseigner `JWT_ACCESS_SECRET` (commande de génération dans le fichier d'exemple).
Pour les tests, copier aussi `apps/api/.env` vers `apps/api/.env.test` en remplaçant la base
`caprice` par `caprice_test`, avec un autre secret et `LOGIN_RATE_LIMIT=1000`.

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

## Comptes

Les comptes **direction** et **administration technique** ne se créent pas depuis l'interface :
ils se créent sur le serveur, avec la CLI de l'API (après `pnpm build`). Un mot de passe
temporaire s'affiche une seule fois et doit être changé à la première connexion.

```bash
pnpm --filter @caprice/api cli create-owner --email patronne@exemple.ci --name "Prénom Nom"
pnpm --filter @caprice/api cli create-super-admin --email admin@exemple.ci --name "Prénom Nom"
pnpm --filter @caprice/api cli reset-password --email patronne@exemple.ci
pnpm --filter @caprice/api cli enable --email patronne@exemple.ci
```

Les comptes **réception** sont créés par la direction depuis l'écran **Équipe**
(`/direction/equipe`). L'écran affiche une seule fois un lien d'activation
`/connexion/activer#jeton=<jeton>`, à copier ou à envoyer par WhatsApp (message prérempli,
rien n'est envoyé automatiquement). Le jeton reste dans le fragment de l'adresse, jamais envoyé au
serveur web ; il fonctionne une fois, pendant 24 h (`PASSWORD_LINK_TTL_HOURS`). Le même écran
réinitialise un mot de passe, déconnecte les appareils, désactive ou réactive un compte (avec
motif, conservé dans le journal).

Les **paramètres du salon** (coordonnées, réseaux sociaux, horaires, fermetures exceptionnelles,
règles de rendez-vous, de livraison et de caisse) se saisissent dans `/direction/parametres`.
Aucune valeur n'est préremplie : un champ vide n'apparaît nulle part sur le site.
