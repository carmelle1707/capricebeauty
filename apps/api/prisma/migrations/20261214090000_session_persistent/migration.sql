-- « Se souvenir de moi » : une session non persistante vit dans des cookies de session du
-- navigateur et expire après 12 h sans activité. Les sessions existantes restent persistantes.
ALTER TABLE "sessions" ADD COLUMN "persistent" BOOLEAN NOT NULL DEFAULT true;
