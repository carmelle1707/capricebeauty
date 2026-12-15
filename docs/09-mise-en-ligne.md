# 09 — Mise en ligne gratuite

_Rédigé le 14 décembre 2026, d'après les conditions des hébergeurs à cette date (elles changent
souvent : les revérifier au moment de s'inscrire)._

## En production (15 décembre 2026)

| Élément | Où |
|---|---|
| Site | <https://caprice-beauty.netlify.app> — projet Netlify `caprice-beauty` (équipe wecode) |
| API | <https://caprice-api.onrender.com> — Blueprint Render `caprice-beauty`, service `caprice-api` |
| Base | Neon, organisation « Caprice Beauty », projet `caprice-beauty` (Francfort, PostgreSQL 17) |

Le rôle `caprice_app` a été créé en SQL (sans droits étendus) ; les adresses secrètes ne sont
enregistrées que dans Render.

## 1. Le montage retenu

| Rôle | Hébergeur | Offre | Carte bancaire |
|---|---|---|---|
| Site public et espaces de gestion (Next.js) | **Netlify** | Free | non |
| API (NestJS) | **Render** | Free | non |
| Base de données (PostgreSQL) | **Neon** | Free | non |

**Pourquoi ces trois-là**
- **Netlify** accepte l'usage commercial sur son offre gratuite. L'offre gratuite de Vercel, elle,
  est réservée à un usage personnel non commercial : un salon qui vend ne peut pas l'utiliser.
- **Neon** : 1 Go de données, sauvegarde de l'historique, mise en veille automatique sans perte.
  Pour un salon, 1 Go représente des années de rendez-vous et de tickets. La base gratuite de
  Render, elle, est supprimée au bout de 30 jours : à ne pas utiliser.
- **Render** fait tourner l'API sans modification du code, et l'offre gratuite ne demande pas de
  carte.

**Les limites à connaître (c'est le prix du gratuit)**
- **L'API s'endort après 15 minutes sans activité** et met environ **une minute à se réveiller**.
  Concrètement : le matin, la première connexion de la réception attend une minute ; sur le site,
  la première visite après une pause peut afficher les pages sans les tarifs ni les coordonnées,
  qui reviennent dès que l'API est réveillée (30 secondes plus tard au plus).
- **Netlify gratuit** : 300 crédits par mois (environ 15 Go de trafic ou 20 mises à jour du site).
  Au-delà, le site est suspendu jusqu'au mois suivant. Largement suffisant au démarrage ; à
  surveiller dans le tableau de bord Netlify.
- **Render** déconseille son offre gratuite pour la production : pas de garantie de disponibilité.

**Quand passer au payant** (aucune modification de code) : dès que la veille gêne l'accueil,
passer l'API Render en offre « Starter » (environ 7 $ par mois) supprime l'attente du matin.

**Autre voie gratuite, toujours allumée** : une machine virtuelle « Always Free » d'Oracle Cloud
(2 processeurs ARM, 12 Go de mémoire en 2026), avec tout le projet dessus. Pas de veille, mais une
carte bancaire est demandée à l'inscription (non débitée), l'installation se fait en ligne de
commande, et Oracle peut récupérer une machine jugée inactive. Non préparée ici.

## 2. Ce que chacun fait

- **Vous** : créer les trois comptes (avec le compte GitHub `carmelle1707`), copier-coller les
  valeurs indiquées. Personne d'autre ne doit créer ces comptes ni connaître leurs mots de passe.
- **Le code** : déjà prêt (`render.yaml`, `apps/web/netlify.toml`, `deploy/neon-roles.sql`).

Comptez une heure, dans cet ordre : la base, puis l'API, puis le site.

## 3. Étape 1 — La base de données (Neon)

1. Créer un compte sur [neon.com](https://neon.com) avec « Continue with GitHub ».
2. **New project** : nom `caprice-beauty`, PostgreSQL 17, région **AWS Europe Central 1
   (Frankfurt)**. Base : `neondb` (par défaut).
3. Générer le mot de passe du rôle applicatif, dans un terminal Ubuntu (WSL) :
   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```
   Le garder dans un gestionnaire de mots de passe, jamais dans un fichier du dépôt.
4. Dans Neon, **SQL Editor** : coller le contenu de `deploy/neon-roles.sql`, remplacer
   `MOT_DE_PASSE_A_GENERER` par ce mot de passe, puis **Run**. La dernière ligne doit afficher
   `caprice_app | f`.
   > Ne pas créer ce rôle dans l'onglet « Roles » de Neon : il y recevrait des droits étendus qui
   > annuleraient la protection du journal d'audit.
5. **Connect** (en haut du projet) → décocher **Connection pooling** → copier l'adresse
   (`postgresql://neondb_owner:…@….eu-central-1.aws.neon.tech/neondb?sslmode=require`).
   C'est **DATABASE_URL**.
6. **DATABASE_APP_URL** est la même adresse, en remplaçant `neondb_owner:<son mot de passe>` par
   `caprice_app:<le mot de passe de l'étape 3>`.

## 4. Étape 2 — L'API (Render)

1. Créer un compte sur [render.com](https://render.com) avec « GitHub », autoriser l'accès au
   dépôt `carmelle1707/capricebeauty`.
2. **New → Blueprint** → choisir le dépôt. Render lit `render.yaml` et propose le service
   `caprice-api` (offre Free, Francfort).
3. Render demande les deux valeurs secrètes : coller **DATABASE_URL** et **DATABASE_APP_URL**
   (étape 1). `JWT_ACCESS_SECRET` est généré automatiquement.
4. **Apply**. Le premier build prend 5 à 10 minutes. Au démarrage, l'API applique les migrations
   (création des tables).
5. Vérifier : ouvrir `https://caprice-api.onrender.com/api/v1/health/ready` (l'adresse exacte est
   affichée en haut du service). La réponse doit indiquer que la base est joignable.

## 5. Étape 3 — Le site (Netlify)

1. Créer un compte sur [netlify.com](https://netlify.com) avec « GitHub ».
2. **Add new project → Import an existing project → GitHub** → `carmelle1707/capricebeauty`.
3. Réglages de build :
   - **Base directory** : laisser vide ;
   - **Package directory** : `apps/web` ;
   - les commandes sont lues dans `apps/web/netlify.toml` (ne rien saisir d'autre).
4. **Environment variables** (avant le premier déploiement) :
   - `API_INTERNAL_URL` = l'adresse de l'API Render, sans barre finale
     (ex. `https://caprice-api.onrender.com`) ;
   - `SITE_URL` = l'adresse du site Netlify (ex. `https://caprice-beauty.netlify.app`) ; on peut
     choisir le nom dans **Site configuration → Change site name** ;
   - **ne pas** mettre `SITE_INDEXABLE` pour l'instant : le site reste invisible des moteurs de
     recherche tant que les tarifs, horaires et photos ne sont pas saisis.
5. **Deploy**. Ouvrir l'adresse du site : l'accueil doit s'afficher.

## 6. Étape 4 — Le compte de la patronne

Les comptes de direction ne se créent pas depuis le site (sécurité). Depuis Ubuntu (WSL), dans le
dossier du projet, avec la **DATABASE_APP_URL** de production :

```bash
cd ~/caprice-beauty/capricebeauty
pnpm --filter @caprice/api build
DATABASE_APP_URL='postgresql://caprice_app:…@…neon.tech/neondb?sslmode=require' \
JWT_ACCESS_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))")" \
pnpm --filter @caprice/api cli create-owner --email 'adresse@de-la-patronne' --name 'Prénom Nom'
```

La commande affiche **un mot de passe temporaire, une seule fois**. La patronne se connecte sur
`/connexion` et doit le changer immédiatement. (Le secret JWT de cette commande ne sert qu'à
démarrer l'outil ; il n'a aucun lien avec celui de l'API.)

## 7. Étape 5 — Ressaisir les informations du salon

La base de production est vide : rien de ce qui a été saisi en développement n'y est copié.
Connectée, la patronne saisit dans **Paramètres** : coordonnées, numéro WhatsApp, réseaux,
horaires, moyens de paiement, règles de caisse ; puis **Prestations**, **Produits & stock**,
**Personnel**, et les comptes de la réception dans **Comptes**.

## 8. Étape 6 — Ouvrir le site aux moteurs de recherche

Quand les tarifs, horaires et photos sont en place : sur Netlify, ajouter `SITE_INDEXABLE` =
`true`, puis **Deploys → Trigger deploy**. Vérifier ensuite :
- `https://<site>/robots.txt` autorise le site et interdit les espaces de gestion ;
- `https://<site>/sitemap.xml` liste les six pages publiques.

## 9. Vérifications après la mise en ligne

- **Connexion et cookies** : se connecter, recharger la page, rester connectée ; se déconnecter.
- **Adresse IP réelle** : après une connexion, dans le SQL Editor de Neon :
  ```sql
  SELECT "ipAddress", "createdAt" FROM sessions ORDER BY "createdAt" DESC LIMIT 3;
  ```
  L'adresse doit être celle de votre connexion internet (visible sur un site comme « quelle est
  mon adresse IP »), pas une adresse de serveur. Si c'est une adresse de serveur, mettre
  `TRUST_PROXY_HOPS` à `3` sur Render ; si c'est une adresse inventée ou vide, à `1`. Ce réglage
  sert à la limitation des tentatives de connexion et au journal.
- **Formulaires** : envoyer une demande de rendez-vous de test et une commande de test, les
  retrouver dans les espaces de gestion, puis les annuler avec le motif « Test de mise en ligne ».

## 10. Sauvegardes

- **Neon** garde un historique qui permet de revenir à un instant récent (durée limitée sur
  l'offre gratuite : voir **Backup & restore** dans le projet).
- En plus, une fois par semaine, exporter la base depuis Ubuntu (WSL) et garder le fichier hors du
  dépôt (disque externe, Google Drive privé) :
  ```bash
  pg_dump 'DATABASE_URL de production' --format=custom --file=caprice-$(date +%F).dump
  ```
  (`sudo apt install postgresql-client` si `pg_dump` est absent ; prendre une version 17 ou plus.)

## 11. En cas de problème

| Symptôme | Cause probable | Que faire |
|---|---|---|
| Site lent ou sans tarifs le matin | L'API dormait | Attendre une minute et recharger ; ou passer Render en Starter |
| Build Render : `Cannot find module` sur Nest ou Prisma | Dépendances de développement absentes | Vérifier que `buildCommand` commence bien par `NODE_ENV=development` |
| Render : « Configuration invalide » au démarrage | Variable manquante | Relire DATABASE_URL, DATABASE_APP_URL, JWT_ACCESS_SECRET dans **Environment** |
| Netlify : erreur `Cannot find module 'next/dist/…'` | Problème connu de Netlify avec pnpm en monorepo | Vérifier le **Package directory** (`apps/web`) ; relancer avec **Clear cache and deploy** |
| Connexion impossible, « session expirée » en boucle | Adresse du site ou de l'API incorrecte | Vérifier `API_INTERNAL_URL` (https, sans barre finale) puis redéployer |
| Site suspendu en fin de mois | Crédits Netlify épuisés | Attendre le mois suivant, ou passer à l'offre payante de Netlify |
