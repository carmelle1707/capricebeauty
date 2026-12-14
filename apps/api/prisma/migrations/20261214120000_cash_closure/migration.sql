-- Clôture de caisse : fond de caisse, totaux figés, cohérence des montants.
ALTER TABLE "cash_closures"
  ADD COLUMN "openingFloat" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "summary" JSONB;

ALTER TABLE "cash_closures"
  ADD CONSTRAINT "cash_closures_amounts" CHECK (
    "openingFloat" >= 0 AND "countedCash" >= 0
    AND "difference" = "countedCash" - "expectedCash"
  );

-- Une clôture ne se modifie ni ne se supprime depuis l'application.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'caprice_app') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON "cash_closures" FROM caprice_app;
  END IF;
END
$$;