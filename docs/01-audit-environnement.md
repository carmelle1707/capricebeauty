# 01 — Audit de l'environnement

Audit réalisé le 11/12/2026 dans WSL (Ubuntu), où le projet sera développé.

## Machine

| Élément | Valeur | Commentaire |
|---|---|---|
| Hôte | Windows 11 Pro 22000, 7,8 Go de RAM | — |
| WSL | Ubuntu 24.04.5 LTS (WSL 2), 4 cœurs | — |
| RAM allouée à WSL | **3,7 Go** (+1 Go de swap) | ⚠️ Juste pour Docker + Next.js + NestJS en parallèle (voir risques) |
| Disque WSL | 180 Go libres | OK |

## Outils

| Outil | Version | Statut |
|---|---|---|
| nvm | 0.40.4 | OK |
| Node.js | 20.20.2 (par défaut), **24.22.2** disponible | On utilisera Node 24, fixé par `.nvmrc` |
| pnpm | 10.34.9 | OK ; on fixera la version via `packageManager` (Corepack 0.36) |
| Git | 2.43.0, identité configurée | OK |
| GitHub CLI | 2.106.1, connecté | OK |
| Clé SSH | ed25519 présente | OK |
| Docker / Compose | 29.1.3 / 2.40.3 | OK |
| psql (client) | absent | Pas nécessaire : on passe par le conteneur |
| Nest CLI | absent (global) | Installé en dépendance de développement du projet |

## Ports et conteneurs existants

| Port | Occupé par | Conséquence |
|---|---|---|
| 5432 | `jobflow-postgres` (autre projet) | **Caprice utilisera le port 5433** |
| 27017 | `showtime-mongodb` (autre projet) | Sans impact |
| 3000, 3001, 4000, 6379, 8080 | libres | web → 3000, api → 4000 |

## Dépôt

- `~/caprice-beauty/capricebeauty`, remote `github.com/carmelle1707/capricebeauty`, branche `main`, **aucun commit**.
- Il contient une génération Next.js lancée avant le changement d'orientation
  (`src/`, `public/`, `package.json`, `node_modules/` partiel, fichiers de configuration).
  Ces fichiers n'ont jamais été commités. Ils seront déplacés ou remplacés en phase 0, après validation.
