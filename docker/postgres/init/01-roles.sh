#!/bin/sh
# Exécuté une seule fois, à la création du volume.
# - caprice_migrator (POSTGRES_USER) : propriétaire du schéma, utilisé par les migrations.
# - caprice_app : rôle de l'application, sans droit DDL.
# - caprice_test : base dédiée aux tests d'intégration.
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-SQL
  CREATE ROLE caprice_app LOGIN PASSWORD '${CAPRICE_APP_PASSWORD}';
  CREATE DATABASE caprice_test OWNER caprice_migrator;
SQL

for db in caprice caprice_test; do
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$db" <<-SQL
    REVOKE CREATE ON SCHEMA public FROM PUBLIC;
    GRANT CONNECT ON DATABASE $db TO caprice_app;
    GRANT USAGE ON SCHEMA public TO caprice_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE caprice_migrator IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO caprice_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE caprice_migrator IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO caprice_app;
SQL
done
