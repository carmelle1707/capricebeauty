-- Les quatre familles de prestations des maquettes (accueil, page Prestations).
-- Seuls les noms sont posés : descriptions, prestations, tarifs et durées restent vides
-- tant que la direction ne les a pas saisis (aucune donnée inventée). Tout est modifiable.

INSERT INTO "service_categories" ("id", "name", "slug", "position", "isActive", "isPublic", "updatedAt")
VALUES
  (gen_random_uuid(), 'Tresses afro', 'tresses-afro', 10, true, true, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'Perruques', 'perruques', 20, true, true, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'Onglerie', 'onglerie', 30, true, true, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'Coiffure enfants', 'coiffure-enfants', 40, true, true, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;

-- Une fourchette de prix a toujours un maximum supérieur au minimum.
ALTER TABLE "services" ADD CONSTRAINT "services_price_range_valid"
  CHECK ("priceMax" IS NULL OR ("price" IS NOT NULL AND "priceMax" > "price"));
