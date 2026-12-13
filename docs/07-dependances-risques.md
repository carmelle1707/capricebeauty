# 07 — Dépendances et risques techniques

Versions relevées sur le registre npm le 11/12/2026. Elles seront **fixées exactement** (sans `^`) pour les paquets
structurants, et le fichier `pnpm-lock.yaml` sera commité.

## 1. Versions retenues

| Domaine | Paquet | Version | Remarque |
|---|---|---|---|
| Runtime | Node.js | **24.22.2** (`.nvmrc`) | requis par Prisma 7 (≥ 24.0), helmet 9 et nestjs-pino (≥ 22.12) |
| Gestionnaire | pnpm | 10.34.x (installé) | la 12.29 existe ; on ne passe pas de version majeure sans besoin |
| Orchestration | turbo | 2.11.x | |
| Langage | typescript | **6.0.3** | ⚠️ la 7.0.2 est la dernière, mais `eslint-config-next` exige < 6.1 et `@nestjs/swagger` ^5.5 ou ^6 |
| Web | next / eslint-config-next | 16.5.1 | |
| Web | react / react-dom | **19.3.x** | ⚠️ `@react-three/fiber` 9.8 exige < 19.4 |
| Web | tailwindcss | 4.3.x | configuration CSS-first |
| Web | gsap / @gsap/react | 3.15.1 / 2.1.2 | |
| Web | three / @react-three/fiber | 0.187.0 / 9.8.2 | Installés à l'étape 2d (versions exactes). drei n'est **pas** installé : inutile pour le ruban du Hero |
| Web | @tanstack/react-query | 5.108.x | |
| Web | react-hook-form / @hookform/resolvers | 7.93.x / 7.0.x | |
| API | @nestjs/core, common, platform-express, testing | **12.6.3** | Express 5 |
| API | @nestjs/config / jwt / swagger / schedule | 12.x | Passport finalement non retenu (voir §4) |
| API | @nestjs/throttler | 6.8.0 | compatible avec Nest 12 |
| API | helmet / cookie-parser | 9.0.0 / 1.4.7 | |
| API | argon2 | 0.45.x | module natif (compilation dans WSL OK) |
| API | nestjs-pino / pino | 5.3.x / 10.4.x | journaux structurés |
| ORM | prisma / @prisma/client / @prisma/adapter-pg | **7.10.1** | ⚠️ le tag `latest` pointe sur `8.0.0-rc.43` : **ne pas utiliser `@latest`** |
| Validation | zod | 4.6.x | partagé web et API |
| Dates | date-fns / @date-fns/tz | 4.4.x / 1.5.x | |
| Base | postgres (Docker) | **17-alpine** | port hôte 5433 |
| Tests | vitest / @playwright/test / supertest / @testcontainers/postgresql | 5.1.x / 1.66.x / 7.3.x / 12.2.x | |

## 2. Risques et parades

| # | Risque | Probabilité | Impact | Parade |
|---|---|:-:|:-:|---|
| R1 | **RAM WSL limitée à 3,7 Go** : Docker, Next (Turbopack), Nest en mode watch, Playwright et TypeScript saturent la mémoire | Haute | Moyen | Seule PostgreSQL tourne dans Docker. Proposer `.wslconfig` (`memory=6GB`, `swap=4GB`), que tu appliques toi-même. Lancer `dev:web` et `dev:api` séparément si besoin |
| R2 | **`nestjs-zod` incompatible avec Nest 12** (pairs ^10 ou ^11) | Certaine | Moyen | Pipe `ZodValidationPipe` maison (~30 lignes) et OpenAPI via `z.toJSONSchema()` natif de Zod 4. Aucune dépendance tierce fragile |
| R3 | **Prisma 7 change de modèle** : générateur `prisma-client` avec `output`, URL dans `prisma.config.ts`, driver adapter `pg` obligatoire, ESM | Moyenne | Moyen | Configuration posée et testée dès la phase 0 (build Nest + client généré). `latest` étant une RC de la v8, la version est fixée |
| R4 | **Contrainte d'exclusion hors schéma Prisma** : une future migration pourrait la supprimer ou signaler une dérive | Moyenne | Élevé | SQL dans une migration dédiée, test d'intégration de concurrence qui échoue si elle disparaît, vérification en CI |
| R5 | **Incompatibilités TypeScript et React** (TS 7, React 19.4) lors des mises à jour automatiques | Moyenne | Moyen | Versions exactes, Renovate ou Dependabot avec regroupement et règles `allowedVersions`, CI obligatoire |
| R6 | **Montée en charge de la 3D** sur les téléphones d'entrée de gamme, fréquents à Abidjan | Haute | Moyen | Chargement différé, détection des capacités (`deviceMemory`, `saveData`, `prefers-reduced-motion`), repli sur l'image statique, budget de JS par page |
| R7 | **Réseau mobile instable** : doubles soumissions d'encaissements ou de demandes | Haute | Élevé | `Idempotency-Key`, boutons désactivés pendant l'envoi, transactions, numérotation contrôlée |
| R8 | **WhatsApp click-to-chat** : aucune preuve d'envoi ni de lecture | Certaine | Faible | Statut `GENERATED` uniquement ; la demande est enregistrée en base avant l'ouverture de WhatsApp. La phase 8 (API Cloud) exige un compte Meta Business vérifié, un numéro dédié et des modèles approuvés |
| R9 | **Données personnelles des clientes** (loi ivoirienne n° 2013-450, ARTCI) | Certaine | Élevé | Consentement marketing explicite, minimisation, droit d'accès et de suppression (anonymisation), sauvegardes chiffrées, mentions légales. **Déclaration ARTCI à vérifier par le salon** |
| R10 | **Fraude interne** (annulations ou remises abusives) | Moyenne | Élevé | Immutabilité, motifs obligatoires, audit en ajout seul, plafonds de remise, clôture de caisse quotidienne avec écart visible par la patronne |
| R11 | **Mobile money** : rapprochement manuel des paiements Orange, MTN, Moov et Wave | Haute | Moyen | Champ `externalReference` et rapport par moyen de paiement. Pas d'intégration d'agrégateur en v1 (pas de fonctionnalité fictive) |
| R12 | **Port 5432 déjà utilisé** (projet jobflow) | Certaine | Faible | Caprice sur le port 5433 |
| R13 | **Hébergement non défini** : CORS, cookies, sauvegardes et coûts en dépendent | — | Élevé | Architecture en même origine via rewrite, portable. Décision à prendre avant la phase 7 |
| R14 | **`argon2` est un module natif** : la compilation peut échouer sur certaines images Docker de production | Faible | Moyen | Image `node:24-bookworm-slim` ; repli possible sur `@node-rs/argon2` (binaires précompilés) |

## 3. Constats de la phase 0

- **NestJS 12 est publié uniquement en ESM** (`"type": "module"`). L'API est donc en ESM natif
  (`module: NodeNext`, imports relatifs suffixés en `.js`) et le client Prisma est généré en ESM
  (`moduleFormat = "esm"`, `importFileExtension = "js"`).
- Les tests NestJS tournent sous Vitest grâce à `unplugin-swc`, qui conserve les métadonnées de décorateurs.
- `eslint-config-next` 16.5.1 embarque des plugins (`import`, `jsx-a11y`, `react`) qui ne déclarent pas encore
  ESLint 10. pnpm émet un avertissement, mais le lint fonctionne. Le gabarit officiel Next utilise la même combinaison.
  À surveiller lors des mises à jour.
- Prisma ne détecte aucune dérive malgré les contraintes SQL manuelles et l'index trigram (`prisma migrate diff` vide).
- La génération Next.js initiale à la racine a été supprimée, comme validé.

## 4. Constats de la phase 1

- **Sans Passport.** L'authentification tient en trois guards globaux (`AuthGuard`, `CsrfGuard`,
  `PermissionsGuard`) et `@nestjs/jwt`. Passport n'apportait rien pour une connexion e-mail + mot de passe
  et ajoutait une couche de typage `any`.
- **Refus par défaut.** Une route sans `@Public`, `@Authenticated`, `@RequirePermissions` ou
  `@RequireAnyPermission` est refusée. Un test parcourt toutes les routes de l'application pour le vérifier.
- **Session vérifiée en base à chaque requête** (une lecture indexée). La déconnexion, la révocation
  et la désactivation d'un compte prennent donc effet immédiatement, sans attendre l'expiration du
  jeton d'accès de 15 minutes.
- **Comptes de réception activés par lien à usage unique** : personne d'autre que l'employée ne
  connaît son mot de passe. Le jeton voyage dans le fragment de l'URL (`#jeton=`), qui n'est jamais
  transmis au serveur.
- **Limite de connexion lue depuis l'environnement à chaque requête** (`LOGIN_RATE_LIMIT`) : le décorateur
  `@Throttle` étant statique, il ne peut pas passer par le service de configuration.
- Sous charge (build Next en parallèle sur 3,7 Go de RAM), le démarrage de l'application de test
  dépassait 10 s : `hookTimeout` est porté à 60 s.
- **Jetons de design provisoires** (crème, chocolat, or ; Cormorant Garamond + Manrope via `next/font`)
  pour les écrans de connexion et les espaces. Ils seront calibrés précisément sur les maquettes en phase 2.

### Complément : écrans Équipe et Paramètres

- **Lien d'activation valable 24 h** (`PASSWORD_LINK_TTL_HOURS`, 1 à 72 h) au lieu de 60 minutes :
  il est transmis par WhatsApp et la personne ne l'ouvre pas forcément tout de suite. Il reste à usage
  unique et invalide les liens précédents.
- **Règle d'accès aux comptes partagée** (`canManageUser` dans `packages/types`) : l'API l'applique,
  le site s'en sert pour n'afficher que les actions que l'API acceptera.
- **Fenêtres modales natives** (`<dialog>`) : focus piégé et arrière-plan inerte assurés par le
  navigateur, sans dépendance. Leur fermeture n'écoute que l'action de l'utilisatrice (Échap, clic sur
  le fond) : écouter l'événement `close` effaçait le lien d'activation au passage d'une fenêtre à
  l'autre (bug trouvé en test navigateur et corrigé).
- **Paramètres enregistrés par section** : chaque section n'envoie que ses champs, validés par le schéma
  partagé, et produit sa propre entrée avant/après dans le journal.
