# Rapport d'avancement — Caprice Beauty Management

_État au 14 décembre 2026. Tout ce qui est listé comme « fait » est poussé sur `main` et vérifié
(lint, types, tests, build, CI GitHub), sauf mention contraire._

## 1. En une phrase

Le **site public est complet** (7 pages fidèles à la planche 04, animations GSAP, ruban 3D) et les
**espaces de gestion fonctionnent** pour la patronne et la réception (connexion, rendez-vous,
demandes, commandes, **caisse**, clientes, prestations, produits et stock, **personnel**, paramètres,
tableau de bord avec le **chiffre d'affaires réellement encaissé**). Une coiffeuse ne peut plus avoir
deux rendez-vous en même temps, et les commandes du site se suivent jusqu'à la remise, stock et
encaissements compris. **La plateforme est en ligne gratuitement** depuis le 15 décembre 2026 :
site sur <https://caprice-beauty.netlify.app> (Netlify), API sur Render, base sur Neon. Le site reste
invisible des moteurs de recherche tant que les tarifs, horaires et photos ne sont pas saisis.
Avant une mise en service, il manque surtout le compte de la patronne en ligne et les dépenses.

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
| Rendez-vous | ✅ | ✅ | Acompte et passage en caisse depuis le planning ; planning par jour, nouveau rendez-vous (téléphone, sur place…), **coiffeuse attribuée** (filtre par personne, chevauchements et absences refusés), arrivée → en cours → terminé, absente, annulation avec motif |
| Clientes | ✅ | ✅ | Recherche (nom, e-mail, numéro), fiche avec notes et historique (rendez-vous, tickets, commandes, réglé, reste à payer), doublons proposés avant création, fusion avec motif (patronne seule si la fiche a des paiements) |
| Demandes | ✅ | ✅ | Demandes du site : planifier le créneau convenu, refuser avec motif, appeler, répondre sur WhatsApp |
| Commandes | ✅ | ✅ | Commandes du site : confirmer (stock réservé), marquer prête, remettre ou livrer (sortie de stock), encaisser y compris en plusieurs fois ou à la livraison, annuler avec motif, historique sur 60 jours |
| Prestations | ✅ (modifier) | ✅ (consulter) | Familles, tarifs, durées, visibilité sur le site |
| Produits & stock | ✅ | ✅ | Catalogue, prix d'achat (patronne seule), entrées, pertes, inventaires |
| Personnel | ✅ | ✅ (absences) | Fiches de l'équipe (poste, téléphone, couleur sur le planning, départ), absences sur des journées entières, rendez-vous à réattribuer signalés |
| Comptes | ✅ | — | Comptes de la réception, liens d'activation, désactivation |
| Paramètres | ✅ | — | Coordonnées, WhatsApp, réseaux, horaires, fermetures, livraison, moyens de paiement, règles de caisse (remise maximale de la réception, annulations) |

**Sécurité** : mots de passe chiffrés (argon2id), sessions renouvelées, protection CSRF, blocage
après échecs, droits vérifiés côté serveur pour chaque action, journal d'audit non modifiable
(qui a fait quoi, avant/après, motif).

### Qualité

- **Tests automatiques** : 131 sur les règles de validation, 108 sur l'API (dont des tests sur une
  vraie base PostgreSQL : droits par rôle, parcours des rendez-vous, stock, commandes, caisse…).
- **CI GitHub** verte à chaque étape poussée.
- Chaque écran vérifié dans le navigateur sur ordinateur (1440 px) et mobile (375 px), données de
  test supprimées ensuite.

## 3. Ce qui reste à faire (par ordre d'importance)

1. **Dépenses et rapports exportables** (patronne). Les petites dépenses payées en espèces entreront alors dans l'attendu de la clôture.
2. **Ajout de photos depuis l'espace de gestion** — demande un espace de stockage de fichiers ;
   aujourd'hui les photos sont dans le code.
3. **Après la mise en ligne** — créer le compte de la patronne en production
   ([docs/09](09-mise-en-ligne.md), étape 4), ressaisir les informations du salon, vérifier
   l'adresse IP enregistrée à la connexion. Nom de domaine propre en option.
4. **Horaires de travail et compétences** du personnel (qui fait quoi, quels jours), pour proposer
   d'office la bonne personne.
5. **WhatsApp Business officiel** (messages automatiques) — phase ultérieure ; aujourd'hui les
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
- **E-mail et nom de la patronne** pour créer son compte en ligne : la commande s'exécute depuis
  l'ordinateur, avec l'adresse secrète de la base (voir [docs/09](09-mise-en-ligne.md), étape 4).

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
| `31d9158` | Fiches clientes : recherche, fiche et historique, doublons, fusion |
| `b6b7b62` | Personnel : fiches, couleurs, absences, attribution des rendez-vous, chevauchements bloqués |
| `aa6b9e3` | Commandes : confirmation avec réservation du stock, prête, remise, encaissement, annulation avec motif |
| `a90bd51` | Mise en ligne gratuite : configuration Render, Netlify et Neon, robots.txt et plan du site, guide pas à pas |
| `7664bd4` | Plateforme déployée : adresses de production consignées |
| `1722ebe` | Visuels d'illustration (Unsplash, Pexels) sur toutes les pages publiques, registre `src/content/images.ts`, mention « Visuel d'illustration » |
| (ce commit) | Hero, retour de la propriétaire : « The Art of Hair » lisible en entier (copie du mot en filet d'or devant le modèle) ; relief en perspective visible aussi sur téléphone (doigt, inclinaison du téléphone, sinon lent mouvement continu) |
| `b246926` | Hero « The Art of Hair » : affiche de campagne en trois plans (fond de studio champagne, grand mot « The Art of Hair », modèle détouré dont les tresses passent devant les lettres), relief à la souris et au défilement sans bibliothèque 3D ; diaporama, deux colonnes et arc doré retirés du Hero ; photo Good Faces (Unsplash), détourage reproductible `apps/web/scripts/hero-cutout.mjs` |
| `d582c36` | Tresse d'or 3D retirée du Hero (à la demande de la propriétaire), sur ordinateur comme sur mobile ; three.js et React Three Fiber désinstallés, le site n'a plus de 3D |
| `47273d1` | Anneau d'or 3D retiré de l'appel à la réservation : le bouton reste seul |
| `1c98834` | API publique : noms et familles des moyens de paiement actifs (jamais d'identifiant ni de numéro) ; réassurance concrète : réponse sur WhatsApp, rendez-vous confirmé par le salon, paiement sur place avec les moyens saisis, quatre savoir-faire ; chaque engagement n'apparaît que si la donnée existe |
| `8a72f35` | « Nos incontournables » n'apparaît qu'à partir de trois prestations au tarif chiffré (sinon il répétait « Nos univers ») ; chaque tuile d'univers affiche le plus petit tarif de sa famille, « Sur devis » ou « Tarif sur demande » |
| `e589f44` | Hero, deuxième revue : la tresse d'or se pose sur la couture entre le crème et le portrait, plus grande, ombre portée sur la photo ; diaporama qui n'affiche plus de cadre vide (photos suivantes préchargées, bascule seulement une fois la photo arrivée, aperçu flou) ; deux boutons sur mobile ; adresse « Angré CHU, Cocody » dans la barre mobile |
| `4979c03` | Deux nouveaux visuels d'illustration (Unsplash) : pinces dorées pour l'aperçu de la boutique, portrait cheveux naturels sur la page Contact (qui n'avait aucune image) |
| `f667bda` | Fin de l'accueil : « Votre rendez-vous en 4 étapes », aperçu de la boutique (produits réels ou annonce), infos pratiques (adresse, horaires, téléphone et WhatsApp si renseignés), numéro à appeler sous la réservation |
| `5ccfff0` | Accueil réordonné (revue d'après Beauty Supply Cosmetics) : « Nos univers » en grandes tuiles qui défilent au doigt sur mobile, « Nos incontournables » avec durées et tarifs réels du catalogue (« Tarif sur demande » tant qu'il est vide) |
| `2dd145f` | Hero : tresse d'or plus grande, lancée sans attendre de geste, lumière qui balaie les brins, contre-jour et ombre portée ; image d'attente plus contrastée |
| `8c28979` | Anneau d'or 3D autour du bouton de réservation, photos découvertes au défilement, fils d'or, fond crème → champagne ; 3D jamais en rendu logiciel, test WebGL différé |
| `c26bb54` | Hero : « tresse d'or » en 3D (trois brins de métal champagne), image fixe immédiate puis 3D en fondu, verticale sur grand écran, couchée au-dessus du titre ailleurs ; remplace le ruban 3D |
