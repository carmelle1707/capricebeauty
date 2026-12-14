# 05 — Principaux endpoints de l'API REST

Préfixe : `/api/v1`. Format JSON. Montants en FCFA entiers. Dates en ISO-8601 UTC.
Une documentation OpenAPI est générée depuis les schémas Zod et servie sur `/api/docs` hors production.

**Conventions**

- Listes : `?cursor=&limit=` (≤ 100), filtres explicites, `?sort=` limité à une liste blanche.
  La réponse a la forme `{ data, nextCursor }`.
- Erreurs : `{ error: { code: "APPOINTMENT_CONFLICT", message, details } }`, avec les codes HTTP 400, 401, 403, 404,
  409 (conflit ou doublon), 422 (règle métier) et 429.
- Les changements d'état sont des **actions nommées** (`POST /appointments/:id/confirm`) plutôt que des `PATCH status`
  libres : chaque transition est validée et auditée.
- `Idempotency-Key` est accepté sur les créations publiques et les encaissements.

## Public (anonyme, limité en débit)

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/public/settings` | nom, coordonnées, horaires, réseaux sociaux, numéro WhatsApp |
| GET | `/public/services` | catalogue publié : familles visibles et leurs prestations visibles (✅ réalisé) |
| GET | `/public/gallery?category=` | galerie publiée, filtrable |
| GET | `/public/products` | boutique : catégories visibles non vides et leurs produits, stock exposé seulement comme `available` (✅ réalisé ; pas de route par produit pour l'instant) |
| POST | `/public/cart/quote` | recalcule un panier (prix et disponibilité serveur) |
| POST | `/public/booking-requests` | crée cliente (ou réutilise) + `Appointment REQUESTED` → renvoie `{ reference, whatsappUrl }` (✅ réalisé ; liste réception : `GET /booking-requests`, `appointments:read`) |
| POST | `/public/orders` | crée `Order PENDING` (prix relus en base, `409 PRODUCT_UNAVAILABLE` / `OUT_OF_STOCK`, livraison refusée si désactivée) → renvoie `{ reference, subtotal, whatsappUrl }` ; le stock n'est pas réservé (✅ réalisé ; liste : `GET /orders`, `orders:read`) |
| POST | `/public/contact-requests` | crée `ContactRequest` → renvoie `{ whatsappUrl }` |

> Aucune réponse publique ne confirme un créneau, une disponibilité ou un paiement : le message affiché est
> « Demande enregistrée — finalisez l'échange sur WhatsApp ».

## Auth

| Méthode | Route |
|---|---|
| POST | `/auth/login` `{ email, password, rememberMe? }` · `/auth/refresh` · `/auth/logout` · `/auth/logout-all` ; `rememberMe: false` : cookies de session du navigateur, session de 12 h renouvelée à l'usage (✅) |
| GET | `/auth/me` (profil + permissions effectives) |
| POST | `/auth/change-password` · `/auth/password-reset/confirm` |

## Utilisateurs, rôles et sessions

| Méthode | Route |
|---|---|
| GET/POST | `/users` |
| GET/PATCH | `/users/:id` |
| POST | `/users/:id/disable` · `/users/:id/enable` · `/users/:id/reset-password` |
| GET | `/roles` (matrice en lecture) |
| GET | `/users/:id/sessions` · DELETE `/sessions/:id` |

## Clientes

| Méthode | Route |
|---|---|
| GET | ✅ `/customers?q=` : chaque mot cherché dans le prénom, le nom ou l'e-mail ; dès 4 chiffres, aussi dans les numéros. 50 résultats au plus (`truncated`), fiches fusionnées exclues (`customers:read`) |
| POST | ✅ `/customers` : numéro déjà pris → `409 CUSTOMER_DUPLICATE` avec le nom de la fiche existante (`customers:create`) |
| GET | ✅ `/customers/duplicates?firstName=&lastName=&phone=&email=&excludeId=` : même numéro, même e-mail ou nom proche (pg_trgm), 6 au plus, à appeler avant une création |
| GET | ✅ `/customers/:id` : fiche, chiffres (visites, à venir, absences, annulations, réglé, reste à payer) et historique (rendez-vous, tickets, commandes) |
| PUT | ✅ `/customers/:id` (`customers:update`) : journalisé avant/après ; fiche fusionnée → `409 CUSTOMER_MERGED` |
| POST | ✅ `/customers/:id/merge` `{ sourceId, reason }` (`customers:merge`) : tout l'historique passe sur la fiche gardée, qui reprend les coordonnées manquantes ; la source est marquée fusionnée et libère son numéro. Réception : source avec paiements → `403 MERGE_NEEDS_OWNER` |
| POST | `/customers/:id/archive` (à venir) |

## Personnel

**Réalisé (14 décembre 2026)** :

| Méthode | Route |
|---|---|
| GET | ✅ `/employees?active=1` : fiches avec absences à venir et nombre de rendez-vous à venir (`employees:read`, patronne et réception) |
| POST · PUT | ✅ `/employees` · `/employees/:id` : création, modification, départ (`isActive: false`) — **patronne seule** (`403 OWNER_ONLY`), journalisé ; départ refusé tant qu'il reste des rendez-vous à venir (`409 EMPLOYEE_HAS_APPOINTMENTS`) |
| POST | ✅ `/employees/:id/absences` `{ startDate, endDate, reason? }` : journées entières, patronne et réception ; renvoie `toReassign`, les rendez-vous déjà attribués sur la période |
| DELETE | ✅ `/employees/:id/absences/:absenceId` (journalisé) |

À venir : horaires de travail (`PUT /employees/:id/schedule`) et compétences
(`PUT /employees/:id/services`).

## Prestations

| Méthode | Route |
|---|---|
| GET | `/services/catalog` : catalogue complet, prestations masquées et archivées comprises (`services:read`) ✅ |
| POST · PUT | `/service-categories` · `/service-categories/:id` (`services:manage`, journalisé) ✅ |
| POST · PUT | `/services` · `/services/:id` : remplacement complet, le tarif est revalidé d'un bloc (`services:manage`, journalisé) ✅ |
| CRUD | `/services/:id/variants` (à venir) |

Pas de suppression : une famille ou une prestation se **masque** du site ou s'**archive**, pour
garder l'historique des rendez-vous et des ventes qui la citent. L'ordre d'affichage se règle par
le champ `position`.

## Rendez-vous et visites

**Réalisé (14 décembre 2026)** :

| Méthode | Route |
|---|---|
| GET | ✅ `/appointments?date=AAAA-MM-JJ` : rendez-vous d'une journée (fuseau du salon), annulés compris, demandes exclues |
| POST | ✅ `/appointments` : saisie réception (téléphone, sur place, WhatsApp…), fiche cliente retrouvée par numéro, statut confirmé |
| POST | ✅ `/appointments/:id/schedule` `{ date, time, durationMinutes, employeeId? }` : confirme une demande du site (`409` si déjà traitée) |
| PUT | ✅ `/appointments/:id/employee` `{ employeeId \| null }` : attribuer, changer ou retirer l'employée d'un rendez-vous confirmé, arrivé ou en cours (journalisé) |
| POST | ✅ `/appointments/:id/status` `{ status, reason? }` : arrivée → en cours → terminé, absente, annulé (motif obligatoire) ; `409 INVALID_TRANSITION` hors parcours ; écriture conditionnelle contre les doubles clics |

`POST /appointments` accepte aussi `employeeId`. **Chevauchements** : une employée ne peut pas avoir
deux rendez-vous confirmés, arrivés ou en cours qui se recouvrent. Le serveur vérifie d'abord (sous
verrou par employée) et répond `409 APPOINTMENT_CONFLICT` avec l'heure et la référence du rendez-vous
en place ; la contrainte d'exclusion de la base reste la garantie finale. Une employée absente ce
jour-là, ou qui ne fait plus partie du personnel, est refusée (`400` sur `employeeId`). Les bornes
`[)` permettent d'enchaîner 10:00–11:00 puis 11:00–12:00 ; un rendez-vous sans employée ne bloque rien.

Cible initiale (à reprendre avec le module Personnel et la caisse) :

| Méthode | Route |
|---|---|
| GET | `/appointments?from=&to=&employeeId=&status=` (planning) |
| GET | `/appointments/availability?date=&serviceIds=&employeeId=` (créneaux libres calculés, usage interne) |
| POST | `/appointments` (saisie réception : téléphone, salon, sans rendez-vous) |
| GET/PATCH | `/appointments/:id` (notes, prestations) |
| POST | `/appointments/:id/confirm` `{ startAt, employeeId }` (`409 APPOINTMENT_CONFLICT` si chevauchement) |
| POST | `/appointments/:id/reschedule` |
| POST | `/appointments/:id/check-in` (visite) · `/start` · `/complete` |
| POST | `/appointments/:id/cancel` `{ reason }` · `/no-show` |
| — | Passage en caisse d'un rendez-vous : `POST /sales` avec `appointmentId` (voir Caisse) |

## Caisse : tickets et paiements

Implémenté. Un ticket est enregistré directement finalisé : les montants sont figés, le stock des produits suivis est décrémenté. Rien ne se modifie : une erreur s'annule avec un motif (le jour même pour la réception, selon les « Règles de caisse »), les remboursements sont réservés à la direction. Le chiffre d'affaires est l'argent reçu (encaissements et acomptes) moins l'argent rendu ; un ticket non payé n'en fait pas partie.

| Méthode | Route | |
|---|---|---|
| GET | `/payment-methods` | ✅ `payments:create` : moyens saisis par la direction (aucun n'est prédéfini) |
| POST · PUT | `/payment-methods` · `/payment-methods/:id` | ✅ `settings:update` : ajout, retrait (`isActive`), jamais de suppression |
| GET | `/cash/day?date=` | ✅ tickets et mouvements d'une journée (fuseau du salon), totaux reçu, remboursé, net et par moyen |
| POST | `/sales` `{ appointmentId?, items, discount, note?, payment? }` | ✅ prestations au prix facturé, produits au prix du catalogue ; acomptes du rendez-vous rattachés ; remise limitée au pourcentage permis à la réception (`settings.receptionistMaxDiscountPercent`) ; `409 ALREADY_CHECKED_OUT`, `APPOINTMENT_NOT_BILLABLE`, `INSUFFICIENT_STOCK` |
| POST | `/sales/:id/void` `{ reason }` | ✅ seulement sans argent encaissé (`409 SALE_HAS_PAYMENTS`) ; produits remis en stock |
| POST | `/payments` `{ kind: PAYMENT\|DEPOSIT, saleId?/appointmentId?, methodId, amount, externalReference? }` | ✅ paiement partiel possible ; pas au-delà du reste ; `409 ALREADY_PAID`, `SALE_REFUNDED`, `HAS_SALE`, `APPOINTMENT_CLOSED` |
| POST | `/payments/:id/void` `{ reason }` | ✅ le jour même ; la réception n'annule que ses propres saisies si la direction le permet ; `409 HAS_REFUNDS`, `PAST_DAY` |
| POST | `/payments/:id/refunds` `{ amount, methodId, reason }` | ✅ direction ; `422 REFUND_EXCEEDS_PAID` |
| POST | `/cash-closures` `{ date, openingFloat, countedCash, note? }` | ✅ `cash-closure:create` : espèces attendues = fond de caisse + espèces reçues − espèces rendues (moyens de type « Espèces ») ; écart = compté − attendu, **explication obligatoire** si l'écart n'est pas nul ; totaux de la journée figés (`summary`) ; une seule clôture par jour (`409 ALREADY_CLOSED`) ; la réception ne clôture que le jour même, la direction aussi un jour passé ; pas de jour à venir. Renvoie la journée |

**Journée close** : `GET /cash/day` renvoie `closure` (montants visibles par la réception le jour même seulement) et `cashNet`. Ensuite, tout ticket, encaissement, remboursement ou annulation de paiement à cette date est refusé (`409 DAY_CLOSED`). Les opérations d'argent d'une même journée sont sérialisées par un verrou transactionnel. La clôture ne se modifie ni ne se supprime (droits retirés au rôle applicatif).

## Produits, catégories et stock

| Méthode | Route |
|---|---|
| GET | `/products/catalog` : catalogue complet, prix d'achat seulement avec `products:read-cost` (`products:read`) ✅ |
| POST · PUT | `/product-categories` · `/product-categories/:id` · `/products` · `/products/:id` (`products:manage`, journalisé ; `initialStock` à la création écrit un mouvement `INITIAL`) ✅ |
| POST | `/products/:id/stock-movements` `{ type: PURCHASE \| LOSS \| ADJUSTMENT, quantity, reason }` (`inventory:adjust`, ligne verrouillée, `409 INSUFFICIENT_STOCK` / `STOCK_NOT_TRACKED` / `NO_CHANGE`) ✅ |
| POST/DELETE | `/products/:id/images` (stockage de fichiers à prévoir) |
| GET | `/inventory/movements?productId=` · `/inventory/low-stock` |

## Commandes

| Méthode | Route |
|---|---|
| GET | ✅ `/orders` : à traiter (en attente, confirmées, prêtes, et remises non soldées) ; `?scope=done` : remises ou annulées des 60 derniers jours (`orders:read`). Chaque commande porte ses paiements, le réglé et le statut de règlement |
| POST | ✅ `/orders/:id/confirm` : réserve le stock disponible (stock − réservé), `409 INSUFFICIENT_STOCK` sinon · `/ready` · `/complete` (la réservation devient une sortie de stock `ORDER`) — `orders:update-status` ; transition impossible → `409 INVALID_TRANSITION` |
| POST | ✅ `/orders/:id/cancel` `{ reason }` (`orders:cancel`) : libère la réservation ; refusée si de l'argent a été reçu (`409 ORDER_HAS_PAYMENTS` : rembourser d'abord) |
| POST | ✅ `/orders/:id/payments` `{ methodId, amount, externalReference }` (`payments:create`) : commande confirmée uniquement (`409 ORDER_NOT_CONFIRMED`), jamais au-delà du reste ; compte dans la caisse du jour et la clôture |
| POST | `/orders` (saisie réception) · `GET /orders/:id` — à venir |

## Dépenses

| Méthode | Route |
|---|---|
| GET/POST | `/expenses` |
| GET | `/expenses/:id` |
| POST | `/expenses/:id/void` |
| CRUD | `/expense-categories` |

## Rapports (OWNER, sauf `/today`)

| Méthode | Route | Contenu |
|---|---|---|
| GET | `/reports/overview?days=7\|30\|90` | ✅ synthèse de la patronne (`reports:read`) : terminés par jour, clientes reçues, annulations, commandes reçues et montant commandé, prestations les plus réalisées, stock sous le seuil, chiffre d'affaires encaissé (reçu, remboursé, net, par moyen) et encaissé net par jour |
| GET | `/reports/today` | ✅ rendez-vous du jour (hors demandes et annulés), clientes reçues, demandes à rappeler, commandes à traiter, net encaissé du jour (si le rôle encaisse) |
| GET | `/reports/summary?from=&to=` | CA encaissé, remboursements, net, dépenses, résultat de caisse, clientes reçues, nouvelles et fidèles, commandes |
| GET | `/reports/revenue?from=&to=&groupBy=day\|week\|month` | série temporelle |
| GET | `/reports/services?from=&to=` | prestations réalisées, CA, durée |
| GET | `/reports/products?from=&to=` | ventes, marges (OWNER), ruptures |
| GET | `/reports/employees?from=&to=` | prestations et CA par employée |
| GET | `/reports/payments?from=&to=` | répartition par moyen de paiement |
| GET | `/reports/export?type=&from=&to=` | CSV (séparateur `;`, UTF-8 avec BOM pour Excel) |

## Notifications, WhatsApp, paramètres et audit

| Méthode | Route |
|---|---|
| GET | `/notifications?unread=true` · POST `/notifications/:id/read` · `/notifications/read-all` |
| GET | `/requests` · POST `/requests/:id/handle` (demandes de contact) |
| POST | `/whatsapp/links` `{ templateKey, customerId?, appointmentId?, orderId?, variables }` → `{ url }` (journalisé) |
| GET/PATCH | `/whatsapp/templates` · GET `/whatsapp/messages` |
| *(phase 8)* | `POST /whatsapp/webhook` (vérification de signature Meta) |
| GET/PATCH | `/settings` · PUT `/settings/opening-hours` · CRUD `/settings/closures` |
| CRUD | `/gallery` · POST `/media` (envoi d'images, validation du type et de la taille, conversion en WebP) |
| GET | `/audit?entityType=&entityId=&actorId=&from=&to=` |
| GET | `/health` (vivacité) · `/health/ready` (base de données) |
