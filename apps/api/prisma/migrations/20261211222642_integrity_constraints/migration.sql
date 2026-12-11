-- Contraintes d'intégrité non exprimables dans le schéma Prisma.
-- Voir docs/03-modele-donnees.md § 3. NE PAS SUPPRIMER : des tests d'intégration en dépendent.

CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Rendez-vous : pas de chevauchement pour une même employée (statuts actifs uniquement)
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_no_overlap"
  EXCLUDE USING gist (
    "employeeId" WITH =,
    tstzrange("startAt", "endAt", '[)') WITH &&
  ) WHERE (
    "employeeId" IS NOT NULL
    AND "startAt" IS NOT NULL
    AND "endAt" IS NOT NULL
    AND "status" IN ('CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS')
  );

ALTER TABLE "appointments" ADD CONSTRAINT "appointments_time_order"
  CHECK ("startAt" IS NULL OR "endAt" IS NULL OR "endAt" > "startAt");
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_deposit_non_negative"
  CHECK ("depositRequired" >= 0);

-- Paiements
ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "payments" ADD CONSTRAINT "payments_has_target"
  CHECK ("saleId" IS NOT NULL OR "orderId" IS NOT NULL OR "appointmentId" IS NOT NULL);
ALTER TABLE "payments" ADD CONSTRAINT "payments_refund_link"
  CHECK (("kind" = 'REFUND') = ("refundOfId" IS NOT NULL));
ALTER TABLE "payments" ADD CONSTRAINT "payments_void_complete"
  CHECK ("status" <> 'VOIDED' OR ("voidReason" IS NOT NULL AND "voidedById" IS NOT NULL AND "voidedAt" IS NOT NULL));

-- Dépenses
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_void_complete"
  CHECK ("status" <> 'VOIDED' OR ("voidReason" IS NOT NULL AND "voidedById" IS NOT NULL AND "voidedAt" IS NOT NULL));

-- Ventes et commandes
ALTER TABLE "sales" ADD CONSTRAINT "sales_amounts_non_negative"
  CHECK ("subtotal" >= 0 AND "discountTotal" >= 0 AND "total" >= 0);
ALTER TABLE "sales" ADD CONSTRAINT "sales_void_complete"
  CHECK ("status" <> 'VOIDED' OR ("voidReason" IS NOT NULL AND "voidedById" IS NOT NULL AND "voidedAt" IS NOT NULL));
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_values_valid"
  CHECK ("quantity" > 0 AND "unitPrice" >= 0 AND "discount" >= 0 AND "total" >= 0);
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_type_target"
  CHECK (("type" = 'SERVICE' AND "serviceId" IS NOT NULL AND "productId" IS NULL)
      OR ("type" = 'PRODUCT' AND "productId" IS NOT NULL AND "serviceId" IS NULL));
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_non_negative"
  CHECK ("subtotal" >= 0 AND "discountTotal" >= 0 AND "deliveryFee" >= 0 AND "total" >= 0);
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_values_valid"
  CHECK ("quantity" > 0 AND "unitPrice" >= 0 AND "total" >= 0);

-- Catalogue et stock
ALTER TABLE "products" ADD CONSTRAINT "products_stock_non_negative"
  CHECK ("stockQuantity" >= 0 AND "reservedQuantity" >= 0 AND "price" >= 0);
ALTER TABLE "services" ADD CONSTRAINT "services_values_valid"
  CHECK ("durationMinutes" > 0 AND ("price" IS NULL OR "price" >= 0));
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_quantity_non_zero"
  CHECK ("quantity" <> 0 AND "stockAfter" >= 0);

-- Paramètres et horaires
ALTER TABLE "salon_settings" ADD CONSTRAINT "salon_settings_singleton" CHECK ("id" = 1);
ALTER TABLE "opening_hours" ADD CONSTRAINT "opening_hours_weekday" CHECK ("weekday" BETWEEN 1 AND 7);
ALTER TABLE "employee_schedules" ADD CONSTRAINT "employee_schedules_range"
  CHECK ("weekday" BETWEEN 1 AND 7 AND "startMinute" >= 0 AND "endMinute" <= 1440 AND "endMinute" > "startMinute");

-- Recherche floue des clientes (détection de doublons probables)
CREATE INDEX "customers_name_trgm" ON "customers"
  USING gin ((coalesce("firstName", '') || ' ' || coalesce("lastName", '')) gin_trgm_ops);

-- Journal d'audit en ajout seul pour le rôle applicatif (s'il existe dans cet environnement)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'caprice_app') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON "audit_logs" FROM caprice_app;
  END IF;
END
$$;
