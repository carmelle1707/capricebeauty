# 03 — Modèle de données

Schéma complet : [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).
Il compte 37 modèles et 16 énumérations, et a été **validé avec Prisma 7.10.1** (`prisma validate`).

## 1. Domaines

| Domaine | Modèles |
|---|---|
| Sécurité | `User`, `Session`, `PasswordResetToken` |
| Personnel | `Employee`, `EmployeeSchedule`, `EmployeeAbsence`, `EmployeeService` |
| Clientes | `Customer` (anti-doublon et fusion) |
| Catalogue des prestations | `ServiceCategory`, `Service`, `ServiceVariant` |
| Rendez-vous et visites | `Appointment`, `AppointmentItem` |
| Caisse | `Sale`, `SaleItem`, `Payment`, `PaymentMethod`, `CashClosure` |
| Boutique et stock | `ProductCategory`, `Product`, `ProductImage`, `StockMovement`, `Order`, `OrderItem` |
| Dépenses | `ExpenseCategory`, `Expense` |
| Communication | `ContactRequest`, `MessageTemplate`, `WhatsAppMessageLog`, `Notification` |
| Contenu | `MediaAsset`, `GalleryItem` |
| Paramètres | `SalonSettings` (une seule ligne), `OpeningHour`, `ClosureDay` |
| Traçabilité | `AuditLog`, `DocumentSequence` |

## 2. Décisions de modélisation

### Trois flux séparés (exigence « séparation CA / commandes / rendez-vous »)

| Notion | Source | Ce qu'elle mesure |
|---|---|---|
| **Rendez-vous** | `Appointment` | activité planifiée et visites (aucun argent) |
| **Commandes** | `Order` | ventes de produits engagées (valeur commandée ≠ argent reçu) |
| **Ventes** | `Sale` | ce qui a été réellement réalisé ou vendu en salon (ticket) |
| **Chiffre d'affaires encaissé** | `Payment` | **uniquement** les paiements `VALID` moins les remboursements, par date `paidAt` |

Les rapports ne mélangent jamais ces quatre notions.

### Paiements partiels, acomptes et remboursements

- Un `Payment` a toujours un **montant strictement positif**. Son sens vient de `kind` : `PAYMENT` et `DEPOSIT`
  font entrer de l'argent, `REFUND` en fait sortir.
- **Paiement partiel** : plusieurs `Payment` sur la même vente ou commande. `amountPaid` et `settlementStatus`
  sont recalculés dans la même transaction.
- **Acompte** : `kind = DEPOSIT` rattaché à un `Appointment` (ou à une `Order`). Au passage en caisse, la vente
  créée depuis le rendez-vous rattache aussi ces acomptes (`saleId`). Ils sont donc déduits du reste à payer,
  sans double comptage dans le chiffre d'affaires.
- **Remboursement** : `kind = REFUND` avec `refundOfId` obligatoire. Le total remboursé ne dépasse jamais le montant
  d'origine (contrôlé en service et testé).
- **Erreur de saisie** : le paiement n'est jamais modifié. Il passe en `status = VOIDED` avec motif, auteur et date,
  puis on ressaisit. Une annulation n'est pas un remboursement : aucun argent n'a bougé.

### Anti-doublon des clientes

- `phoneE164` est **unique**. Le numéro est normalisé côté API (`+225XXXXXXXXXX`, prise en charge des formats
  « 07 07… », « 2250707… », avec espaces ou tirets).
- Avant toute création, une recherche de doublons probables (même téléphone, e-mail, ou nom proche par
  `pg_trgm`) est proposée à la réceptionniste.
- La **fusion** déplace rendez-vous, ventes, commandes et paiements vers la fiche conservée. La fiche absorbée
  passe à `mergedIntoId` avec `phoneE164 = null`. L'opération est auditée.
- Une demande publique avec un téléphone connu **réutilise** la fiche existante sans exposer ses données.

### Conflits de rendez-vous

- Une demande publique (`REQUESTED`) ne bloque aucun créneau : elle n'a pas encore d'horaire garanti.
- À la confirmation, l'API vérifie les horaires d'ouverture, les fermetures, les horaires et absences de l'employée,
  puis les chevauchements.
- La garantie finale est une **contrainte d'exclusion PostgreSQL**, qui empêche deux rendez-vous actifs d'une même
  employée de se chevaucher, même avec deux réceptionnistes qui valident en même temps.

### Stock

- `stockQuantity` est un cache. La vérité est la somme des `StockMovement`, chacun portant `stockAfter`.
- Une commande `CONFIRMED` augmente `reservedQuantity`. Au passage en `COMPLETED`, un mouvement `ORDER` est créé et la
  réservation libérée. À l'annulation, seule la réservation est libérée.
- Toute sortie verrouille la ligne produit (`FOR UPDATE`) et refuse un stock négatif.

### Tarifs configurables sans invention

`Service.priceType` couvre les tarifs fixes, « à partir de », en fourchette et sur devis. Aucun tarif n'est mis en
seed : la patronne saisit son catalogue dans l'espace de gestion.

## 3. Contraintes SQL complémentaires

Elles seront ajoutées dans la première migration (`prisma migrate dev --create-only`, puis édition du SQL).

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Pas de chevauchement de rendez-vous actifs pour une même employée
ALTER TABLE appointments ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (
    "employeeId" WITH =,
    tstzrange("startAt", "endAt", '[)') WITH &&
  ) WHERE ("employeeId" IS NOT NULL AND "startAt" IS NOT NULL
           AND status IN ('CONFIRMED','CHECKED_IN','IN_PROGRESS'));

ALTER TABLE appointments ADD CONSTRAINT appointments_time_order
  CHECK ("startAt" IS NULL OR "endAt" > "startAt");

-- Montants et quantités
ALTER TABLE payments   ADD CONSTRAINT payments_amount_positive  CHECK (amount > 0);
ALTER TABLE payments   ADD CONSTRAINT payments_has_target
  CHECK ("saleId" IS NOT NULL OR "orderId" IS NOT NULL OR "appointmentId" IS NOT NULL);
ALTER TABLE payments   ADD CONSTRAINT payments_refund_link
  CHECK ((kind = 'REFUND') = ("refundOfId" IS NOT NULL));
ALTER TABLE payments   ADD CONSTRAINT payments_void_reason
  CHECK (status <> 'VOIDED' OR ("voidReason" IS NOT NULL AND "voidedById" IS NOT NULL));
ALTER TABLE expenses   ADD CONSTRAINT expenses_amount_positive  CHECK (amount > 0);
ALTER TABLE sale_items ADD CONSTRAINT sale_items_qty_positive   CHECK (quantity > 0 AND "unitPrice" >= 0);
ALTER TABLE order_items ADD CONSTRAINT order_items_qty_positive CHECK (quantity > 0 AND "unitPrice" >= 0);
ALTER TABLE products   ADD CONSTRAINT products_stock_non_negative
  CHECK ("stockQuantity" >= 0 AND "reservedQuantity" >= 0);
ALTER TABLE salon_settings ADD CONSTRAINT salon_settings_singleton CHECK (id = 1);

-- Recherche floue des clientes (doublons probables)
CREATE INDEX customers_name_trgm ON customers
  USING gin ((coalesce("firstName",'') || ' ' || coalesce("lastName",'')) gin_trgm_ops);

-- Journal d'audit en ajout seul pour le rôle applicatif
REVOKE UPDATE, DELETE ON audit_logs FROM caprice_app;
```

> La base utilise deux rôles PostgreSQL : `caprice_migrator`, propriétaire du schéma, qui sert aux migrations,
> et `caprice_app`, qui sert à l'exécution et n'a ni droit DDL ni droit de modifier ou supprimer l'audit.

## 4. Seed

Le seed est **uniquement technique**. Il crée la ligne `SalonSettings` avec le nom « Caprice Beauty », sans aucune
autre valeur, ainsi que les 7 lignes `OpeningHour` vides et les clés de `MessageTemplate`, avec des textes neutres
modifiables. Aucun tarif, horaire, numéro, produit ni compte n'est créé.

Un jeu de données de **démonstration** séparé (`seed:demo`), clairement marqué comme fictif, servira aux tests et aux
captures. Il est interdit en production : le script refuse de s'exécuter si `NODE_ENV=production`.
