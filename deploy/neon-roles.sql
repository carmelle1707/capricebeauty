-- Base de production Neon : rôle applicatif, à exécuter UNE fois dans l'éditeur SQL de Neon,
-- AVANT le premier déploiement de l'API (guide : docs/09-mise-en-ligne.md, étape 1).
--
-- Le rôle est créé ici en SQL, et non dans l'onglet « Roles » de la console : un rôle créé par
-- la console reçoit les droits étendus de Neon (lecture et écriture sur toutes les tables), ce
-- qui annulerait les protections ci-dessous.
--
-- `neondb_owner`, créé avec le projet, reste le propriétaire du schéma : c'est lui qui applique
-- les migrations (DATABASE_URL). L'application se connecte avec `caprice_app` (DATABASE_APP_URL) :
-- elle lit et écrit, mais ne peut ni modifier le schéma ni effacer le journal d'audit ou une
-- clôture de caisse (droits retirés par les migrations).
--
-- Remplacer MOT_DE_PASSE_A_GENERER par le mot de passe généré à l'étape 1 du guide
-- (au moins 32 caractères aléatoires ; Neon refuse les mots de passe faibles).

CREATE ROLE caprice_app WITH LOGIN PASSWORD 'MOT_DE_PASSE_A_GENERER';

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE neondb TO caprice_app;
GRANT USAGE ON SCHEMA public TO caprice_app;
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO caprice_app;
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO caprice_app;

-- Vérification : une ligne « caprice_app | f » (f = sans droits étendus).
SELECT r.rolname,
       pg_has_role('caprice_app', 'neon_superuser', 'member') AS droits_etendus
FROM pg_roles r WHERE r.rolname = 'caprice_app';
