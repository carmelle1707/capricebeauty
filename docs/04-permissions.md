# 04 — Rôles et permissions

## 1. Principes

- **Tout est contrôlé côté API.** Le front masque les menus pour l'ergonomie, mais seule l'API autorise.
- Les **permissions sont fines** (`ressource:action`). Les rôles sont des ensembles de permissions définis dans le code
  (`packages/types/src/permissions.ts`) et testés de façon exhaustive.
- **Refus par défaut.** Une route sans `@RequirePermissions(...)` ni `@Public()` fait échouer les tests
  (test de couverture des routes).
- Les **données sensibles sont filtrées dans les réponses**, pas seulement dans les requêtes. Par exemple,
  `costPrice` n'est jamais sérialisé pour une réceptionniste.
- Les **actions sensibles** (annulation, remboursement, fusion, changement de rôle, paramètres) exigent un motif
  et créent une entrée d'audit.

## 2. Rôles

| Rôle | Mission | Accès aux données métier |
|---|---|---|
| **OWNER** (patronne) | pilotage, finances, personnel, paramètres | complet |
| **RECEPTIONIST** | opérations quotidiennes | opérationnel, sans marges ni rapports financiers globaux |
| **SUPER_ADMIN** | administration technique | **aucun accès automatique** aux clientes, ventes, paiements, dépenses ou rapports |

## 3. Matrice

✅ autorisé · ◐ autorisé avec restriction (voir les règles) · — refusé

| Permission | OWNER | RECEPTIONIST | SUPER_ADMIN |
|---|:-:|:-:|:-:|
| `customers:read` / `customers:create` / `customers:update` | ✅ | ✅ | — |
| `customers:merge` | ✅ | ◐ ¹ | — |
| `customers:export` | ✅ | — | — |
| `appointments:read` / `appointments:create` / `appointments:update` | ✅ | ✅ | — |
| `appointments:cancel` / `appointments:no-show` | ✅ | ✅ | — |
| `employees:read` | ✅ | ✅ (planning) | — |
| `employees:manage` (fiches, horaires, absences) | ✅ | ◐ ² | — |
| `services:read` | ✅ | ✅ | — |
| `services:manage` (catalogue, tarifs) | ✅ | — | — |
| `products:read` | ✅ | ✅ (sans prix d'achat) | — |
| `products:manage` | ✅ | — | — |
| `products:read-cost` (prix d'achat, marges) | ✅ | — | — |
| `inventory:read` | ✅ | ✅ | — |
| `inventory:adjust` (réception, perte, inventaire) | ✅ | ◐ ³ | — |
| `orders:read` / `orders:update-status` | ✅ | ✅ | — |
| `orders:cancel` | ✅ | ✅ | — |
| `sales:create` / `sales:finalize` | ✅ | ✅ | — |
| `sales:discount` | ✅ | ◐ ⁴ | — |
| `sales:void` | ✅ | ◐ ⁵ | — |
| `payments:create` (paiement, acompte) | ✅ | ✅ | — |
| `payments:void` | ✅ | ◐ ⁵ | — |
| `payments:refund` | ✅ | — ⁶ | — |
| `cash-closure:create` | ✅ | ✅ | — |
| `cash-closure:read` | ✅ | ◐ (le jour même) | — |
| `expenses:create` | ✅ | ◐ ⁷ | — |
| `expenses:read` / `expenses:void` | ✅ | — | — |
| `reports:read` (chiffre d'affaires, statistiques) | ✅ | — | — |
| `reports:today` (activité du jour) | ✅ | ✅ | — |
| `reports:export` | ✅ | — | — |
| `requests:read` / `requests:handle` (contacts) | ✅ | ✅ | — |
| `whatsapp:generate-link` | ✅ | ✅ | — |
| `whatsapp:templates-manage` | ✅ | — | — |
| `gallery:manage` / `media:upload` | ✅ | — | — |
| `settings:read` | ✅ | ✅ | ◐ (paramètres techniques) |
| `settings:update` (salon, horaires, moyens de paiement) | ✅ | — | — |
| `users:read` | ✅ | — | ✅ |
| `users:manage-staff` (comptes RECEPTIONIST) | ✅ | — | ✅ |
| `users:manage-owner` (comptes OWNER) | — | — | ◐ ⁸ |
| `sessions:revoke` | ✅ (ses employées) | — | ✅ |
| `audit:read-business` | ✅ | — | — |
| `audit:read-technical` (connexions, comptes) | ✅ | — | ✅ |
| `system:health` | — | — | ✅ |

### Règles de restriction

1. **Fusion de fiches par la réceptionniste** : seulement pour des fiches sans paiement, sinon la patronne valide.
   *(décision à confirmer)*
2. **Personnel** : la réceptionniste saisit les absences ; la patronne gère fiches et horaires.
   ✅ Appliqué côté serveur (`403 OWNER_ONLY` sur la création et la modification des fiches).
3. **Stock** : la réceptionniste enregistre les réceptions fournisseur ; les ajustements d'inventaire et les pertes
   sont réservés à la patronne. *(à confirmer)*
4. **Remises** : jusqu'à `SalonSettings.receptionistMaxDiscountPercent`. Au-delà, l'API refuse
   (`403 DISCOUNT_LIMIT`). `null` = aucune remise autorisée à la réceptionniste.
5. **Annulation** (la clôture de caisse fige la journée : plus aucune annulation, remboursement ni encaissement à cette date, pour personne) : la réceptionniste ne peut annuler **que ses propres saisies, le jour même, avant la clôture de
   caisse**, si `receptionistCanVoidSameDay` est activé. Ensuite, seule la patronne peut annuler.
6. **Remboursements** : réservés à la patronne par défaut. *(à confirmer : délégation possible sous un plafond)*
7. **Dépenses** : la réceptionniste peut enregistrer une petite dépense de caisse (sortie d'espèces), qui apparaît
   dans la clôture. Elle ne voit pas la liste globale des dépenses. *(à confirmer)*
8. **Compte OWNER** : créé par CLI serveur. Le SUPER_ADMIN peut désactiver un compte OWNER (incident de sécurité)
   mais **ne peut ni le réactiver ni réinitialiser son mot de passe** depuis l'interface. Cela passe par une procédure
   CLI journalisée. Le SUPER_ADMIN ne peut donc pas se donner un accès métier par détour.

## 4. Vérifications au-delà du rôle (contrôles d'objet)

- Une réceptionniste ne peut pas modifier une vente **finalisée** ni une commande **COMPLETED**.
- Toute route `/:id` vérifie l'existence et l'état de l'objet. Les erreurs ne révèlent rien :
  `404` aussi bien pour un objet inexistant que pour un objet interdit, ce qui empêche l'énumération.
- Les points d'entrée publics ne renvoient **jamais** de données personnelles : une demande avec un numéro connu
  répond de façon identique à une nouvelle cliente.

## 5. Implémentation

```ts
// packages/types/src/permissions.ts
export const ROLE_PERMISSIONS = {
  OWNER: [...],
  RECEPTIONIST: [...],
  SUPER_ADMIN: [...],
} as const satisfies Record<Role, readonly Permission[]>;

// apps/api — contrôleur
@Post(':id/refunds')
@RequirePermissions('payments:refund')
@Audit('payment.refund')
refund(@Param('id') id: string, @Body(new ZodPipe(refundSchema)) dto: RefundInput) { … }
```

Les restrictions ◐ sont des **politiques** testées unitairement (`policies/*.policy.ts`), appelées dans les services.
