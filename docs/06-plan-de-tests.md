# 06 — Plan de tests

## 1. Pyramide et outils

| Niveau | Outil | Portée | Où |
|---|---|---|---|
| Statique | `tsc --noEmit`, ESLint, Prettier, `prisma validate` | tout le monorepo | CI à chaque push |
| Unitaire | **Vitest 5** | `packages/validation`, utilitaires (argent, fuseau, téléphone, WhatsApp), politiques de permission, calculs de solde | CI |
| Intégration API | Vitest + Supertest + **PostgreSQL réel** (Testcontainers, avec repli sur `caprice_test`) | chaque module : routes, transactions, contraintes SQL | CI (le service Docker est disponible) |
| Bout en bout | **Playwright 1.66** | parcours critiques web, en desktop et en mobile (Pixel 7, iPhone 14) | CI sur `main` + avant chaque livraison |
| Performance | Lighthouse CI | pages publiques | CI sur les pages publiques |
| Sécurité | tests dédiés, `pnpm audit`, en-têtes | auth, autorisations, entrées | CI |

> La base de test n'est jamais simulée pour la logique métier : les contraintes d'exclusion, les verrous et les
> transactions ne se testent qu'avec un vrai PostgreSQL.

## 2. Scénarios métier obligatoires

### Permissions

- [ ] **Matrice exhaustive** : pour chaque route et chaque rôle (et un anonyme), le code HTTP attendu.
  Le test est généré à partir de `ROLE_PERMISSIONS`.
- [ ] Une route sans décorateur de permission fait échouer le test de couverture.
- [ ] SUPER_ADMIN reçoit `403` sur clientes, ventes, paiements, dépenses, rapports et audit métier.
- [ ] RECEPTIONIST ne reçoit jamais `costPrice` (vérification du JSON sérialisé).
- [ ] RECEPTIONIST : remise au-delà du plafond → `403` ; annulation d'une saisie d'une autre personne, ou après clôture → `403`.
- [ ] Accès à un objet par identifiant deviné → `404` uniforme.

### Clientes

- [x] `07 07 07 07 07`, `+225 0707070707` et `2250707070707` se normalisent vers le même `phoneE164` → `409 CUSTOMER_DUPLICATE`.
- [x] Une demande publique avec un numéro existant réutilise la fiche, et la réponse est identique à celle d'une nouvelle cliente.
- [x] La fusion déplace tout l'historique, la fiche source est marquée comme fusionnée et un audit est créé.
- [x] Réception : fusion d'une fiche qui a des paiements → `403 MERGE_NEEDS_OWNER` ; fusion d'une fiche avec elle-même → `409`.
- [x] Doublons proposés avant création : même numéro, même e-mail, nom proche (sans accent).

### Rendez-vous

- [x] Création ou attribution sur un créneau qui chevauche pour la même employée → `409 APPOINTMENT_CONFLICT` (heure et référence du rendez-vous en place dans le message).
- [ ] **Concurrence** : 10 confirmations simultanées sur le même créneau → exactement 1 succès (contrainte d'exclusion).
- [x] Écriture directe en base d'un chevauchement → refusée par la contrainte `appointments_no_overlap`.
- [x] Les bornes `[)` permettent d'enchaîner 09:30–11:30 puis 11:30–12:00.
- [x] Employée absente ce jour-là → `400` sur `employeeId` (« absente »).
- [ ] Hors horaires d'ouverture ou jour de fermeture → refus (non contrôlé pour l'instant).
- [x] Un rendez-vous annulé libère le créneau de l'employée.

### Personnel

- [x] Réception : création ou modification d'une fiche → `403 OWNER_ONLY` ; super administrateur → `403`.
- [x] Réception : ajout et retrait d'une absence ; absence dans le passé ou qui en recouvre une autre → `400`.
- [x] Absence posée sur des rendez-vous déjà attribués → renvoyés dans `toReassign`.
- [x] Départ d'une employée qui a encore des rendez-vous à venir → `409 EMPLOYEE_HAS_APPOINTMENTS`.
- [ ] Une demande `REQUESTED` ne bloque aucun créneau ; un rendez-vous annulé libère le créneau.
- [ ] Transitions interdites (`COMPLETED` → `CONFIRMED`, etc.) → `422 INVALID_TRANSITION`.

### Caisse et paiements

- [ ] Vente à 25 000, acompte de 5 000 sur le rendez-vous, puis passage en caisse → reste 20 000 et statut `PARTIALLY_PAID`.
- [ ] Deux paiements de 10 000 → `PAID` ; un troisième → `422 OVERPAYMENT` (sauf règle de monnaie rendue à définir).
- [ ] Remboursement > montant payé → `422` ; deux remboursements concurrents → la somme ne dépasse jamais le payé.
- [ ] Paiement annulé : exclu du CA, motif obligatoire, audit avant/après.
- [ ] Montant ≤ 0 ou non entier → `400` (Zod) **et** rejet par le `CHECK` SQL (défense en profondeur).
- [ ] Numérotation : 50 créations concurrentes → 50 numéros uniques et consécutifs.
- [ ] Clôture de caisse : espèces attendues = encaissements en espèces − remboursements en espèces − petites dépenses de caisse.

### Stock et commandes

- [x] Confirmer une commande au-delà du disponible (stock − réservé) → `409 INSUFFICIENT_STOCK`.
- [ ] Deux confirmations concurrentes sur la dernière unité → une seule réussit (verrou de ligne en place, pas encore de test concurrent).
- [x] Annulation d'une commande confirmée → réservation libérée, aucun mouvement de stock.
- [x] Le site et le comptoir ne vendent pas un produit réservé ; la remise transforme la réservation en sortie `ORDER`.
- [x] Encaissement d'une commande : refusé avant confirmation et au-delà du reste ; une commande remise non soldée reste « à traiter » ; annulation refusée tant que de l'argent est reçu.
- [ ] Après `n` mouvements, `stockQuantity` égale la somme des mouvements (test d'invariant).
- [ ] Prix envoyé par le client ignoré : seul le prix serveur fait foi.

### Rapports et fuseau horaire

- [ ] Un paiement à 23:59 et un autre à 00:01, heure d'Abidjan, tombent sur deux jours distincts.
- [ ] Le test est rejoué avec un fuseau de paramètres fictif (par exemple `Europe/Paris`) pour prouver qu'aucun UTC n'est codé en dur.
- [ ] CA encaissé ≠ total des commandes ≠ nombre de rendez-vous, avec un jeu de données où ces trois valeurs divergent.

### WhatsApp

- [ ] Le lien généré a le format `https://wa.me/<numéro sans +>?text=<encodé>` ; les accents, émojis et retours à la ligne sont bien encodés.
- [ ] La demande est enregistrée **avant** la génération du lien. Si l'enregistrement échoue, aucun lien n'est renvoyé.
- [ ] Les variables de modèle absentes ne laissent pas de `{{…}}` dans le message.

## 3. Sécurité

- [ ] Force brute : à partir de la 6ᵉ tentative, `429` et verrouillage progressif.
- [ ] Cookies `httpOnly`, `Secure` (hors développement), `SameSite=Lax` et `Path` corrects.
- [ ] Réutilisation d'un jeton de rafraîchissement déjà tourné → toute la famille de sessions est révoquée.
- [ ] Requête de modification sans jeton CSRF → `403`.
- [ ] Changement de mot de passe → les autres sessions sont révoquées.
- [ ] En-têtes : CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`.
- [ ] Envoi de fichier : type MIME réel vérifié, taille maximale, SVG refusé.
- [ ] Journal d'audit : `UPDATE` et `DELETE` refusés au rôle `caprice_app` (test SQL).

## 4. Front (Playwright)

| Parcours | Desktop | Mobile |
|---|:-:|:-:|
| Accueil : rendu, navigation, CTA WhatsApp, `prefers-reduced-motion` | ✅ | ✅ |
| Galerie : filtres par catégorie | ✅ | ✅ |
| Demande de rendez-vous : étapes, validation, message WhatsApp, aucune fausse confirmation | ✅ | ✅ |
| Panier → demande de commande | ✅ | ✅ |
| Connexion, redirection selon le rôle, déconnexion | ✅ | ✅ |
| Réception : créer une cliente, confirmer un rendez-vous, arrivée, encaissement partiel | ✅ | ✅ |
| Patronne : tableau de bord sur mobile | — | ✅ |
| Accessibilité : axe-core sans violation sérieuse ni critique | ✅ | ✅ |

## 5. Critères qualité par phase

- 0 erreur TypeScript, 0 erreur ESLint, build de production OK.
- Couverture ≥ 80 % des lignes sur `packages/*` et sur les services métier de l'API (paiements, rendez-vous, stock : ≥ 90 %).
- Pages publiques en Lighthouse mobile : Performance ≥ 90, Accessibilité ≥ 95, Bonnes pratiques ≥ 95, SEO ≥ 95.
- LCP < 2,5 s et CLS < 0,1 en 4G simulée ; la 3D ne bloque jamais le LCP.
