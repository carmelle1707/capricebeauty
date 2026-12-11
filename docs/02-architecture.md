# 02 — Architecture technique

## 1. Vue d'ensemble

```
                    ┌──────────────────────────────────────────────┐
 Clientes ─────────▶│  apps/web  (Next.js 16, App Router)          │
 (mobile surtout)   │  ├─ (public)     site vitrine + boutique     │
                    │  ├─ (auth)       connexion                    │
 Réceptionniste ───▶│  ├─ reception/*  espace opérationnel          │
 Patronne ─────────▶│  ├─ direction/*  tableau de bord décisionnel  │
 Super admin ──────▶│  └─ admin/*      administration technique     │
                    └───────────────┬──────────────────────────────┘
                                    │  /api/v1/*  (même origine via rewrite)
                                    ▼
                    ┌──────────────────────────────────────────────┐
                    │  apps/api  (NestJS 12, REST, Express 5)       │
                    │  Guards : Auth → Permissions → Throttler      │
                    │  Modules métier (18) · Audit · Prisma          │
                    └───────────────┬──────────────────────────────┘
                                    ▼
                    ┌──────────────────────────────────────────────┐
                    │  PostgreSQL 17  (Docker en développement)     │
                    └──────────────────────────────────────────────┘
       WhatsApp v1 : liens wa.me générés par l'API ; la demande est d'abord enregistrée en base.
```

**Principe de même origine.** Le navigateur ne parle qu'au domaine du site. Next.js relaie `/api/v1/*` vers NestJS
(`rewrites`). Les cookies de session sont donc `httpOnly`, `Secure` et `SameSite=Lax` sur un seul domaine,
sans CORS et sans jeton accessible au JavaScript.

## 2. Monorepo pnpm

```
capricebeauty/
├─ apps/
│  ├─ web/                      Next.js 16 · React 19.3 · Tailwind 4 · GSAP · R3F
│  │  ├─ src/app/
│  │  │  ├─ (public)/           accueil, prestations, galerie, le-salon, boutique,
│  │  │  │                      panier, reservation, contact
│  │  │  ├─ (auth)/connexion/
│  │  │  ├─ reception/          tableau du jour, planning, rendez-vous, clientes,
│  │  │  │                      caisse, commandes, stock, demandes
│  │  │  ├─ direction/          synthèse, chiffre d'affaires, prestations, commandes,
│  │  │  │                      paiements, dépenses, personnel, rapports, paramètres
│  │  │  └─ admin/              utilisateurs, sessions, journal technique
│  │  ├─ src/components/        ui/ (design system), public/, backoffice/, three/
│  │  ├─ src/lib/               client API, formatage FCFA et dates, WhatsApp, session
│  │  └─ src/proxy.ts           redirections d'ergonomie (l'autorisation reste côté API)
│  └─ api/                      NestJS 12
│     ├─ prisma/                schema.prisma, migrations/, seed.ts (technique uniquement)
│     ├─ prisma.config.ts       URL de base de données (Prisma 7)
│     └─ src/
│        ├─ main.ts, app.module.ts
│        ├─ common/             guards, décorateurs, pipe Zod, filtres d'erreurs,
│        │                      intercepteur d'audit, money, timezone, numérotation
│        ├─ prisma/             PrismaService (adapter-pg)
│        └─ modules/            auth, users, roles, customers, employees, services,
│                               appointments, products, categories, orders, sales,
│                               payments, expenses, inventory, reports,
│                               notifications, whatsapp, settings, audit, public
├─ packages/
│  ├─ types/                    types partagés (DTO de réponse, enums, permissions)
│  ├─ validation/               schémas Zod 4 partagés (formulaires web = entrées API)
│  └─ config/                   tsconfig de base, ESLint, Prettier
├─ docker/                      compose.yaml (postgres:17-alpine sur le port 5433)
├─ docs/                        ce dossier de conception
├─ .github/workflows/ci.yml     lint · typecheck · tests · build
├─ pnpm-workspace.yaml, turbo.json, .nvmrc (24), package.json
```

- **Turborepo** orchestre `dev`, `build`, `lint`, `typecheck` et `test` avec un cache. Les applications tournent
  directement dans WSL ; seule PostgreSQL tourne dans Docker, pour économiser la RAM.
- **`packages/validation`** est la source unique des règles d'entrée. Le même schéma Zod valide le formulaire
  côté web et le corps de requête côté API (pipe NestJS maison, voir les risques).
- **`packages/types`** exporte les énumérations (alignées sur Prisma), les codes de permission et les types de réponse.
  Le web n'importe jamais le client Prisma.

## 3. Backend NestJS

### Découpage en modules

| Module | Responsabilité |
|---|---|
| Auth | connexion, rotation du jeton de rafraîchissement, déconnexion, changement et réinitialisation du mot de passe, verrouillage |
| Users | comptes (création, désactivation, rôle) |
| Roles | matrice rôle → permissions (dans le code, exposée en lecture) |
| Customers | fiches, recherche, détection de doublons, fusion, historique |
| Employees | personnel, horaires, absences, compétences |
| Services | catégories, prestations, variantes, tarifs |
| Appointments | demandes, planification, conflits, visites (arrivée → fin), annulation, absence de la cliente |
| Products / Categories | catalogue produits et catégories |
| Inventory | mouvements de stock, ajustements, alertes de stock bas |
| Orders | commandes (site, WhatsApp, salon), cycle de vie, réservation de stock |
| Sales | tickets de caisse (prestations réalisées et produits vendus en salon) |
| Payments | encaissements, acomptes, paiements partiels, remboursements, annulations, clôture de caisse |
| Expenses | dépenses et catégories |
| Reports | indicateurs, séries temporelles, exports CSV |
| Notifications | notifications internes (nouvelle demande, stock bas…) |
| WhatsApp | modèles de messages, génération de liens, journal ; plus tard : WhatsApp Business Platform |
| Settings | paramètres du salon, horaires, fermetures, moyens de paiement |
| Audit | journal en ajout seul et consultation |
| Public | points d'entrée anonymes (lecture du catalogue, création de demandes), avec limitation de débit |

### Chaîne d'une requête

`helmet` → `cookie-parser` → identifiant de requête → **ThrottlerGuard** → **AuthGuard** (jeton d'accès)
→ **PermissionsGuard** (`@RequirePermissions('payments:create')`) → **ZodValidationPipe** → contrôleur
→ service (transaction Prisma) → **AuditInterceptor** (avant/après sur les actions sensibles) → filtre d'erreurs
(format uniforme `{ error: { code, message, details } }`).

### Règles d'implémentation

- **Transactions.** Toute opération financière ou de stock se fait dans une transaction Prisma en isolation
  `Serializable`, ou avec un verrou de ligne `SELECT … FOR UPDATE` sur le produit ou la vente concernés.
- **Argent.** Les montants sont des entiers en FCFA, sans `Float` ni arrondi implicite. Les remises sont plafonnées
  par des règles métier. Le formatage `12 500 FCFA` se fait uniquement à l'affichage.
- **Temps.** La base stocke en UTC. Le « jour comptable » se calcule avec le fuseau des paramètres
  (`Africa/Abidjan`, UTC+0 sans heure d'été) via `@date-fns/tz`. Le code ne suppose jamais que le fuseau vaut UTC.
- **Numérotation.** `DocumentSequence` est incrémentée dans la même transaction que le document
  (RDV-, VTE-, CMD-, PAY-, DEP-), ce qui évite les doublons sous concurrence.
- **Immutabilité financière.** Un paiement, une dépense ou une vente finalisée ne se modifie jamais : on l'annule
  avec un motif obligatoire, puis on ressaisit si besoin. Chaque annulation est auditée.
- **Pagination** par curseur, filtres explicites et tri contrôlé (liste blanche).
- **Idempotence.** Les créations publiques et les encaissements acceptent un en-tête `Idempotency-Key`
  pour éviter les doubles saisies sur un réseau mobile instable.

## 4. Authentification

| Élément | Choix |
|---|---|
| Identifiant | e-mail et mot de passe (pas d'inscription publique : comptes créés en interne) |
| Hachage | argon2id (paramètres OWASP) |
| Jeton d'accès | JWT signé, durée de 15 min, en cookie `httpOnly` |
| Rafraîchissement | jeton opaque à rotation, stocké haché (`Session`) ; une réutilisation révoque toute la famille |
| Protection CSRF | `SameSite=Lax`, même origine, plus double jeton CSRF sur les requêtes de modification |
| Force brute | limitation de débit par IP et par compte, verrouillage progressif (`failedLoginCount` / `lockedUntil`) |
| Premier compte | créé par une commande CLI serveur (`pnpm --filter api user:create-owner`), jamais par le seed |
| Changement de mot de passe | obligatoire à la première connexion ; révoque les autres sessions |
| Évolution | double authentification TOTP pour OWNER et SUPER_ADMIN (phase de durcissement) |

## 5. Frontend

- **Site public.** Pages en Server Components, données publiques lues côté serveur avec revalidation
  par étiquettes (`revalidateTag` appelé par l'API quand le catalogue change).
- **Panier.** Stocké sur l'appareil (localStorage). Les prix sont recalculés par l'API à la soumission :
  le client ne fixe jamais un prix.
- **Back-office.** Composants client avec TanStack Query (cache, mutations, mises à jour optimistes) et
  react-hook-form avec les schémas partagés. L'interface est pensée mobile d'abord pour la patronne.
- **Animations.** GSAP 3.15 (`@gsap/react`, ScrollTrigger) réservé au site public, respectant `prefers-reduced-motion`.
- **3D du Hero.** React Three Fiber chargé à la demande (`next/dynamic`, `ssr:false`) après l'affichage, désactivé
  sur les appareils faibles et en mode d'économie de données. L'image du Hero reste l'élément LCP.
- **Design system.** Jetons Tailwind 4 (`@theme`) issus des maquettes : crème, brun chocolat, or, serif d'affichage
  et sans-serif de texte.

## 6. Environnements

| Environnement | Contenu |
|---|---|
| Développement | WSL : `pnpm dev` (web 3000, api 4000) + `docker compose up db` (PostgreSQL 5433) |
| Tests | base PostgreSQL éphémère (Testcontainers) ou base `caprice_test` dans le même conteneur |
| Production | **à décider** (voir les questions ouvertes) : hébergement du web, de l'API, de la base, du stockage des images, des sauvegardes |

## 7. Feuille de route par phases

Chaque phase est livrable, testée et commitée séparément.

| Phase | Contenu | Critère de fin |
|---|---|---|
| **0. Fondations** | monorepo pnpm et Turborepo, configuration TypeScript, ESLint et Prettier, Docker Postgres, intégration continue GitHub, squelettes `apps/web` et `apps/api` (route `/health`), Prisma et première migration, `packages/types` et `packages/validation` | `pnpm lint typecheck test build` passe en local et en CI |
| **1. Sécurité et paramètres** | Auth, Users, Roles et permissions, Audit, Settings, création du compte OWNER en CLI, écran de connexion | tests de la matrice des permissions au vert |
| **2. Site public** | design system, accueil fidèle aux maquettes (GSAP, 3D), prestations, galerie filtrable, le salon, contact, alimentés par l'API publique et les paramètres | Lighthouse mobile ≥ 90 en performance et en accessibilité |
| **3. Clientes et rendez-vous** | Customers (doublons, fusion), Employees, catalogue des prestations, demandes publiques avec lien WhatsApp, planning de la réception, conflits, visites | tests de concurrence anti-chevauchement au vert |
| **4. Caisse** | Sales, Payments (partiels, acomptes, remboursements, annulations), moyens de paiement, clôture de caisse | rapprochement des soldes exact sur les scénarios de test |
| **5. Boutique et stock** | Products, Categories, Inventory, catalogue public, panier, commandes, stock réservé et décrémenté | aucun stock négatif possible |
| **6. Pilotage** | Expenses, tableau de bord de la patronne, rapports, exports CSV, notifications internes | indicateurs vérifiés sur un jeu de données de test |
| **7. Mise en production** | durcissement (double authentification, en-têtes de sécurité), sauvegardes, supervision, déploiement | recette avec le salon |
| **8. Plus tard** | WhatsApp Business Platform (API Cloud, webhooks, statuts), rappels automatiques | — |
