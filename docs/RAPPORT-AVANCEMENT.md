# Rapport d'avancement — Caprice Beauty Management

_État au 14 décembre 2026. Tout ce qui est listé comme « fait » est poussé sur `main` et vérifié
(lint, types, tests, build, CI GitHub), sauf mention contraire._

## 1. En une phrase

Le **site public est complet** (7 pages fidèles à la planche 04, animations GSAP, ruban 3D) et les
**espaces de gestion fonctionnent** pour la patronne et la réception (connexion, rendez-vous,
demandes, commandes, **caisse**, prestations, produits et stock, personnel, paramètres, tableau de
bord avec le **chiffre d'affaires réellement encaissé**). Avant une mise en service, il manque
surtout les fiches clientes, le personnel et la mise en ligne.

## 2. Ce qui est fait

### Site public (clientes)

| Page | Contenu | État |
|---|---|---|
| Accueil | Hero « Investissez dans vos cheveux », diaporama, réassurance, expertises, galerie, salon, appel à la réservation | ✅ |
| Prestations | Familles et tarifs saisis par la patronne, filtres, demande de rendez-vous | ✅ |
| Produits | Catalogue, panier, commande enregistrée puis envoyée sur WhatsApp | ✅ |
| Galerie | Réalisations filtrables, agrandissement, navigation clavier | ✅ |
| Le salon | Espaces, valeurs, **photo de l'équipe** (tirée de la dernière vidéo), venir au salon | ✅ |
| Contact | Coordonnées, formulaire de demande de rendez-vous enregistré + message WhatsApp | ✅ |
| Connexion | Écran de la planche, « Se souvenir de moi » réel | ✅ |

**Animations** : apparitions au défilement et diaporama en GSAP (chargés au premier geste pour la
vitesse), **ruban doré en 3D** (Three.js / React Three Fiber) dans le Hero sur ordinateur, avec un
arc dessiné en remplacement sur mobile, sur appareil modeste ou si l'on demande moins d'animations.
Revérifié ce soir : le ruban 3D s'affiche bien.

**Performance mesurée (Lighthouse, accueil)** : mobile 93, ordinateur 99, accessibilité 100.

### Espaces de gestion

| Rubrique | Patronne | Réception | Ce qu'elle fait |
|---|---|---|---|
| Accueil / Tableau de bord | ✅ | ✅ | « Bonjour, … », activité du jour, encaissé aujourd'hui, rendez-vous du jour |
| Synthèse « Activité du salon » | ✅ | — | 7/30/90 jours : chiffre d'affaires encaissé (reçu, remboursé, net, par moyen), encaissé par jour, prestations terminées, clientes reçues, commandes, annulations, prestations les plus réalisées, stock à réapprovisionner |
| Caisse | ✅ | ✅ | Tickets (prestations, produits, remise), encaissements partiels, acomptes, remboursements (patronne), annulations avec motif, totaux du jour par moyen de paiement, **clôture du soir** (fond de caisse, espèces comptées, écart expliqué, journée figée) |
| Rendez-vous | ✅ | ✅ | Acompte et passage en caisse depuis le planning ; planning par jour, nouveau rendez-vous (téléphone, sur place…), arrivée → en cours → terminé, absente, annulation avec motif |
| Clientes | ✅ | ✅ | Recherche (nom, e-mail, numéro), fiche avec notes et historique (rendez-vous, tickets, commandes, réglé, reste à payer), doublons proposés avant création, fusion avec motif (patronne seule si la fiche a des paiements) |
| Demandes | ✅ | ✅ | Demandes du site : planifier le créneau convenu, refuser avec motif, appeler, répondre sur WhatsApp |
| Commandes | ✅ | ✅ | Commandes reçues du site |
| Prestations | ✅ (modifier) | ✅ (consulter) | Familles, tarifs, durées, visibilité sur le site |
| Produits & stock | ✅ | ✅ | Catalogue, prix d'achat (patronne seule), entrées, pertes, inventaires |
| Personnel | ✅ | — | Comptes de la réception, liens d'activation, désactivation |
| Paramètres | ✅ | — | Coordonnées, WhatsApp, réseaux, horaires, fermetures, livraison, moyens de paiement, règles de caisse (remise maximale de la réception, annulations) |

**Sécurité** : mots de passe chiffrés (argon2id), sessions renouvelées, protection CSRF, blocage
après échecs, droits vérifiés côté serveur pour chaque action, journal d'audit non modifiable
(qui a fait quoi, avant/après, motif).

### Qualité

- **Tests automatiques** : 126 sur les règles de validation, 105 sur l'API (dont des tests sur une
  vraie base PostgreSQL : droits par rôle, parcours des rendez-vous, stock, commandes, caisse…).
- **CI GitHub** verte à chaque étape poussée.
- Chaque écran vérifié dans le navigateur sur ordinateur (1440 px) et mobile (375 px), données de
  test supprimées ensuite.

## 3. Ce qui reste à faire (par ordre d'importance)

1. **Personnel (fiches employées)** — affectation d'une coiffeuse à un rendez-vous. La base bloque
   déjà deux rendez-vous qui se chevauchent pour la même employée, mais ce blocage ne s'appliquera
   qu'une fois les employées affectées.
2. **Commandes : suite du parcours** — confirmer, préparer, remettre, avec réservation puis sortie
   du stock.
3. **Dépenses et rapports exportables** (patronne). Les petites dépenses payées en espèces entreront alors dans l'attendu de la clôture.
4. **Ajout de photos depuis l'espace de gestion** — demande un espace de stockage de fichiers ;
   aujourd'hui les photos sont dans le code.
5. **Mise en ligne** — hébergement, nom de domaine, sauvegardes, retrait du `noindex`.
6. **WhatsApp Business officiel** (messages automatiques) — phase ultérieure ; aujourd'hui les
   liens WhatsApp avec message prérempli fonctionnent.

## 4. Ce qu'il faut de votre part

- **Horaires d'ouverture** du salon (à saisir dans Paramètres) : inconnus, donc non affichés.
- **Tarifs et prestations** : à saisir par la patronne dans « Prestations » ; le site n'affiche
  aucun prix inventé.
- **Produits** : à saisir dans « Produits & stock ».
- **Moyens de paiement acceptés** (espèces, Wave, Orange Money, MTN, carte…) : à saisir dans
  Paramètres, sinon la caisse ne peut rien encaisser. Et, si besoin, la remise maximale permise à
  la réception (par défaut, les remises sont réservées à la patronne).
- **Photos** : aucune photo de perruque ; les images actuelles viennent de captures de vidéos
  TikTok (basse définition). De vraies photos amélioreraient nettement le rendu.
- **Accord des personnes** visibles (clientes, enfants via leurs parents, équipe) avant la mise en
  ligne, même de dos.
- **Choix de l'hébergement** pour la mise en ligne.

## 5. Points d'attention

- Les chiffres et prénoms de la planche (prix, statistiques, « Awa ») étaient des exemples : aucun
  n'a été recopié. Les écrans affichent uniquement ce qui est enregistré.
- Les coordonnées réelles (adresse, téléphones, TikTok) sont dans la base de développement, pas dans
  le code : il faudra les ressaisir dans Paramètres en production.
- Écarts assumés avec la planche : « Adresse e-mail » au lieu de « Email ou identifiant » ;
  « Mot de passe oublié » explique la démarche au lieu d'envoyer un e-mail (pas d'envoi d'e-mails) ;
  rubriques Planning/Rapports absentes du menu tant que leurs écrans n'existent pas.

## 6. Historique des étapes poussées

| Commit | Étape |
|---|---|
| `6158630` | Phase 0 : monorepo, Docker, PostgreSQL, CI |
| `150a728` | Phase 1 : authentification, rôles, audit, paramètres |
| `2bdc979` | Écrans Équipe et Paramètres |
| `95b56ff` → `663221b` | Site : maquettes, cadre, Hero, sections, ruban 3D, contrôle qualité |
| `db4b9c5` | Accueil aligné sur la planche 04 |
| `64f7ba6` | Prestations |
| `9ca6781` | Galerie |
| `07c41ee` | Le salon |
| `0fc246b`, `77dfcdd` | Contact et demandes de rendez-vous |
| `d97de37` | Produits, panier, commandes |
| `05f1101` | Connexion |
| `93562a7` | Menu latéral des espaces, accueil du jour, photo de l'équipe |
| `e2e9e12` | Rendez-vous : planning, planification des demandes, parcours |
| `0271d9e` | Tableau de bord de la patronne |
| `e513ff4` | Caisse : tickets, encaissements, acomptes, remboursements, chiffre d'affaires |
| `fccd510` | Clôture de caisse : fond, espèces comptées, écart expliqué, journée figée |
| (ce commit) | Fiches clientes : recherche, fiche et historique, doublons, fusion |
