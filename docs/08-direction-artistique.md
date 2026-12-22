# 08 — Direction artistique et plan de la phase 2 (site public)

Les maquettes fournies par le salon sont la référence. Ce document ne les réinterprète pas : il
consigne les choix faits entre leurs variantes, les valeurs relevées dessus, et les écarts imposés
par les règles du projet (aucune donnée inventée, accessibilité).

## 1. Sources

| Fichier | Contenu | Rôle |
|---|---|---|
| [01-planche-six-pages.png](maquettes/01-planche-six-pages.png) | Accueil, Prestations, Galerie, Le salon, Réservation, Contact | référence des **pages intérieures** |
| [02-accueil-variante-salon.png](maquettes/02-accueil-variante-salon.png) | accueil desktop et mobile, photo de l'intérieur du salon | **référence de l'accueil** (choix du salon, 12/12/2026) |
| [03-accueil-variante-portrait.png](maquettes/03-accueil-variante-portrait.png) | accueil desktop et mobile, portrait d'une cliente | référence des **expertises sur mobile** (vignettes rondes) et de la bande de réassurance |

Le cadre « Démarrer le projet avec Claude Code » en bas de la planche (commandes `create-next-app`,
arborescence proposée) ne fait pas partie du design : le projet a déjà son architecture (docs 02).

## 2. Décisions

| Sujet | Décision | Origine |
|---|---|---|
| Haut de l'accueil | photo pleine largeur de l'intérieur du salon, texte à gauche sur un fondu crème | choix du salon (variante 02) |
| Diaporama | les 3 tirets sous les boutons (desktop et mobile) indiquent 3 vues : elles seront alimentées par les vidéos du salon | variante 02 |
| Expertises sur mobile | 4 vignettes rondes côte à côte | choix du salon (variante 03) |
| Images en attendant les vidéos | emplacements neutres aux couleurs du site, marqués « photo à venir » | choix du salon |
| En-tête | celui de la variante 02 sur tout le site : logotype sur une ligne, bouton « Réserver » cerclé | cohérence avec l'accueil choisi |
| Barre du haut | adresse et état d'ouverture du jour à gauche ; réseaux sociaux à droite **s'ils sont renseignés**, sinon les expertises comme sur la variante 02 | proposition : l'état d'ouverture vient des horaires saisis |
| Réassurance (4 engagements) | reprise sous les expertises | variante 03 |
| Pied de page | absent des maquettes : à dessiner dans la même famille (fond brun, logotype, coordonnées, horaires, réseaux) | à valider à l'étape 2a |

Les photos des maquettes sont des illustrations : elles ne représentent ni le salon ni ses
clientes et ne seront jamais utilisées sur le site.

## 3. Palette relevée

Relevés au pixel sur les maquettes (aplats moyennés), puis ajustés quand le contraste WCAG l'exige.

| Jeton | Valeur | Relevé | Usage |
|---|---|---|---|
| `cream` | `#fbf2eb` | `#fbf3eb`, `#f9f1eb` | fond des pages |
| `cream-header` | `#f9f0ea` | `#f7eee9`, `#fcf1eb` | fond de l'en-tête |
| `sand` | `#efe2d6` | indicateur inactif `#ebdacc` | fonds secondaires, emplacements d'image |
| `ink` | `#2b1a12` | titres (lecture visuelle, l'anticrénelage fausse le relevé) | titres, texte principal |
| `espresso` | `#3a2518` | bouton principal `#3a2518`, `#3b2618` | bouton principal, pied de page |
| `bark` | `#86624b` | barre du haut 02 : `#967158` | barre du haut — **assombrie** : texte blanc à 4,4:1 sur la valeur relevée, 5,4:1 ici |
| `cocoa` | `#5c4133` | — | texte secondaire (8,4:1) |
| `muted` | `#7a6455` | sous-titres `#67443c` | texte discret (5,0:1) |
| `gold` | `#a87a3e` | « cheveux. » `#966119`→`#a87a3e`, bouton or `#b3883e` | **grands textes seulement** (3,4:1, suffisant au-delà de 24 px) |
| `gold-deep` | `#8a5f2a` | — | petits textes dorés (surtitres, liens) : 5,1:1 |
| `gold-line` | `#b48e57` | filets `#b48e57`, indicateur actif `#ae833b` | filets, arcs, indicateurs (décor, sans contrainte de contraste) |

## 4. Typographie

- **Affichage** : serif à fort contraste, romain pour les titres, italique doré pour le mot mis en
  valeur (« *cheveux.* »). Cormorant Garamond (déjà chargé) est le candidat ; il sera comparé à la
  maquette en rendu réel à l'étape 2a avant d'être confirmé.
- **Texte** : sans-serif humaniste (Manrope, déjà chargé).
- **Logotype** : « CAPRICE BEAUTY » en capitales serif, « BEAUTY » plus clair, souligné d'un trait
  doré calligraphique. Il sera redessiné en SVG (pas de texte vectorisé approximatif) ; si le salon a
  un logo officiel, il le remplace.
- Hiérarchie de l'accueil desktop (maquette à 1 080 px de large) : titre principal ≈ 64 px sur trois
  lignes, titres de section ≈ 38 px avec filets latéraux, libellés de cartes ≈ 26 px en serif.

## 5. Accueil, section par section

| Section | Desktop | Mobile | Données |
|---|---|---|---|
| Barre du haut | brune, 1 ligne | 1 ligne, condensée | adresse, horaires du jour, réseaux : **Paramètres** |
| En-tête | logotype, 5 liens (soulignement du lien actif), « Réserver » cerclé avec icône WhatsApp | logotype + menu (panneau plein écran) | — |
| Hero | photo du salon à droite et en fond, fondu crème à gauche, titre sur 3 lignes, phrase d'accroche, 2 boutons, 3 tirets, arc doré en bas à gauche | photo en haut, texte centré dessous, un seul bouton « Réserver » pleine largeur | accroche : **Paramètres** (phrase d'accroche) ou texte des maquettes |
| Nos expertises | titre centré entre deux filets, 4 cartes photo (coins arrondis, libellé serif + flèche) | 4 vignettes rondes + libellé | catégories des maquettes ; photos : vidéos du salon |
| Citation | « Un moment pour vous. Une beauté qui vous ressemble. » en italique, entre filets | idem, sur 2 lignes | texte des maquettes |
| Réassurance | 4 engagements avec icône fine et séparateurs verticaux | grille 2 × 2 | texte des maquettes |
| Galerie (aperçu), Le salon, Appel à la réservation | non dessinés sur l'accueil : composés à partir des pages Galerie, Le salon et du bandeau « Envie d'une prestation ? » de la planche | — | — |
| Pied de page | à dessiner (section 2) | — | **Paramètres** |

## 6. Ce qui ne sera pas inventé

Les maquettes contiennent des informations qui doivent venir du salon, pas du code :

- **Adresse « Cocody Angré CHU », horaires « 08h – 19h », « Dim : sur demande »** : affichés depuis les
  Paramètres. Tant qu'ils ne sont pas saisis, l'élément n'apparaît pas.
- **« 1000+ clientes satisfaites », « 1 équipe dévouée », « 4+ expertises »** (page Le salon) : non
  affichés tant que le salon ne fournit pas de chiffres réels ; le nombre d'expertises sera compté
  depuis le catalogue.
- **Carte Google Maps** (page Contact) : lien vers le `googleMapsUrl` des Paramètres. Une carte
  intégrée charge des traceurs tiers : elle ne s'affichera qu'après consentement, ou pas du tout.
- **Réseaux sociaux** (TikTok, Instagram, Facebook) : icônes affichées seulement pour les liens saisis.
- **Réservation** (page 05) : le parcours en 4 étapes se termine par un récapitulatif et l'ouverture
  de WhatsApp. L'étape « Confirmation » ne confirme **aucun** rendez-vous : elle confirme l'envoi de la
  demande, que le salon validera. Cette page relève de la phase 3 (demandes enregistrées en base).

## 7. Mouvement et 3D

- **GSAP** : entrée du titre ligne par ligne (masque vertical, 0,9 s, décalage 0,12 s), fondu enchaîné
  lent entre les vues du diaporama avec léger zoom, apparition des sections au défilement (une fois,
  sans rejouer). Aucune animation ne bloque la lecture ni l'action ; `prefers-reduced-motion` coupe tout.
- **3D subtile** : l'arc doré de la maquette (en bas à gauche du hero) devient un ruban doré en 3D,
  fin, qui ondule lentement et réagit à peine au pointeur. Chargé après l'affichage de la page
  (`next/dynamic`, `ssr: false`), jamais sur un appareil faible, en mode économie de données ou avec
  `prefers-reduced-motion` : l'arc SVG statique le remplace. La photo reste l'élément principal (LCP).

## 8. Plan de la phase 2

Chaque étape est livrée, vérifiée (types, lint, build, rendu desktop et mobile) et présentée avant la
suivante. L'accueil doit être validé avant les autres pages.

| Étape | Contenu |
|---|---|
| 2a | jetons de design définitifs, typographies, logotype SVG, barre du haut, en-tête, menu mobile, pied de page, lecture des Paramètres publics côté serveur |
| 2b | hero (photo, diaporama, GSAP), sans la 3D |
| 2c | expertises, citation, réassurance, aperçu galerie, le salon, appel à la réservation |
| 2d | ruban 3D et ses garde-fous de performance |
| 2e | recette de l'accueil : Lighthouse mobile ≥ 90 (performance et accessibilité), liens, clavier, tailles d'écran |
| 2f | après validation : Prestations, Galerie (filtres, vidéos), Le salon, Contact |
| médias | dès réception des vidéos : extraction d'images fixes et de courtes boucles, compression (AVIF/WebP, MP4 H.264 muet), remplacement des emplacements |

## 9. Étape 2a réalisée

- **Jetons** : la palette de la section 3 est dans `apps/web/src/app/globals.css`. Les petits textes
  dorés de l'espace de gestion passent à `gold-deep` (contraste suffisant).
- **Logotype** (`components/brand/logotype.tsx`) : vrai texte en Cormorant Garamond, paraphe doré en
  SVG. À remplacer par le logo officiel s'il existe.
- **Pictogrammes** (`components/brand/icons.tsx`) : dessinés à la main, en trait fin ; aucune
  bibliothèque d'icônes ajoutée. Les réseaux sociaux sont cités en toutes lettres plutôt qu'en logos.
- **Barre du haut** : « Salon de beauté », quartier (ou ville) et état d'ouverture du jour, calculé dans
  le navigateur à la minute près, dans le fuseau du salon (`packages/validation/src/opening-status.ts`,
  testé). Rien n'est affiché si les horaires du jour ne sont pas renseignés.
- **En-tête** : collant au défilement ; « Réserver » ouvre WhatsApp avec un message prérempli quand le
  numéro est renseigné, sinon mène à Contact.
- **Menu mobile** : panneau plein écran sur `<dialog>` natif (focus, Échap, défilement bloqué).
- **Pied de page** (proposition, à valider) : fond espresso, logotype clair, liens du site, coordonnées,
  horaires de la semaine et réseaux. Chaque bloc n'apparaît que si l'information est renseignée. Lien
  discret « Espace équipe » vers la connexion.
- **Paramètres publics** : lus côté serveur avec cache (`lib/public-settings.ts`). Une modification faite
  dans les Paramètres apparaît sur le site en une minute environ. Si l'API ne répond pas, le site
  s'affiche sans les informations du salon.
- **Pages Prestations, Galerie, Le salon, Contact** : présentes pour que la navigation fonctionne, elles
  indiquent simplement « Cette page est en préparation » jusqu'à l'étape 2f.
- **Image extraite de la vidéo** : `apps/web/src/assets/medias/tresses-afro.png`, 224 × 420 pixels,
  recadrée sous les incrustations TikTok. Utilisable seulement en petite vignette (expertise « Tresses
  afro », étape 2c) ; à remplacer par une vraie photo dès que possible.

## 10. Étape 2b réalisée : le Hero

- **Composition** (variante 02) : sur ordinateur, la photo occupe les 80 % de droite et se fond dans le
  crème vers la gauche, le texte est posé par-dessus ; sur mobile, la photo est en haut et se fond vers
  le bas, le texte est centré dessous avec un seul bouton « Réserver ».
- **Photo** : un emplacement « Intérieur du salon · Photo à venir » tant qu'aucune photo n'existe. Les
  vues se déclarent dans `apps/web/src/app/(site)/_home/hero-slides.ts` ; la première est chargée en
  priorité (`next/image`, AVIF/WebP).
- **Diaporama** : il n'apparaît qu'à partir de deux vues. Fondu enchaîné toutes les 6,5 s avec une lente
  mise au point ; en pause au survol ou au clavier, arrêté dès qu'on choisit une vue, désactivé avec
  « moins d'animations ». Repères cliquables et annoncés aux lecteurs d'écran.
- **Mouvement** :
  - l'entrée du titre (lignes révélées derrière un masque), du texte, des boutons et le tracé de l'arc
    sont en **CSS** : ils démarrent au premier affichage, sans attendre le JavaScript, donc sans
    clignotement ni retard du plus grand élément affiché (LCP) ;
  - **GSAP** (avec ScrollTrigger) pilote ce qui dépend du temps et du défilement : le diaporama et un
    léger décalage de la photo au défilement (ordinateur uniquement) ;
  - avec `prefers-reduced-motion`, tout s'affiche immédiatement, sans mouvement.
- **Arc doré** : version SVG statique dessinée au chargement ; elle restera le repli du ruban 3D (2d).
- **Textes** : ceux de la maquette (« Investissez dans vos cheveux. », « L'art de révéler votre beauté,
  jusque dans les moindres détails. »).

## 11. Étape 2c réalisée : les sections de l'accueil

Ordre : Hero, Nos expertises, citation, réassurance, aperçu de la galerie, présentation du salon,
appel à la réservation. Tous les textes viennent des maquettes.

- **Nos expertises** : cartes photo arrondies avec libellé en serif et flèche (ordinateur : 4 colonnes,
  tablette : 2 × 2), vignettes rondes sur mobile. Les données sont dans
  `apps/web/src/content/expertises.ts`. Seule « Tresses afro » a une image (extraite de la vidéo, basse
  définition : un peu floue sur tablette et ordinateur) ; les trois autres affichent « Photo à venir ».
- **Citation** : « Un moment pour vous. Une beauté qui vous ressemble. » entre deux filets.
- **Réassurance** : les 4 engagements de la variante 03, pictogrammes faits main, séparateurs verticaux
  sur ordinateur, grille 2 × 2 sur mobile.
- **Aperçu de la galerie** (« Nos réalisations · Galerie beauté ») : une grande case et trois petites,
  toutes en emplacements nommés par catégorie tant qu'aucune réalisation n'est photographiée.
- **Le salon** : texte et trois points de la page « Le salon » de la planche, nom du salon lu dans les
  Paramètres. Les chiffres de la maquette (« 1000+ clientes »…) ne sont **pas** affichés.
- **Appel à la réservation** (« Envie d'une prestation ? ») : composé **sans photo** plutôt que de
  répéter un troisième emplacement « Intérieur du salon » ; filets dorés en rappel de l'arc du Hero.
  Sans numéro WhatsApp renseigné, le texte et le bouton deviennent « Nous contacter ».
- **Apparitions au défilement** (GSAP ScrollTrigger) : une seule fois, par petits groupes. Seuls les
  éléments encore sous l'écran au chargement sont masqués puis révélés : rien de visible ne clignote.
  Coupées avec « moins d'animations ».

## 12. Étape 2d réalisée : le ruban doré en 3D

- **Rendu** : deux rubans (le ruban épais au dégradé doré et le filet fin) qui reprennent exactement
  les tracés de l'arc SVG, dans le même repère 420 × 260. Le ruban se vrille lentement, ce qui fait
  jouer la lumière sur sa face, et ne se déplace que de quelques pixels ; le pointeur accentue à peine
  la vrille. Caméra orthographique, pas de tone mapping (`flat`) pour garder les couleurs de la
  palette. Fichiers : `_home/hero-ribbon.tsx` (décision et repli) et `_home/ribbon-scene.tsx` (scène).
- **Garde-fous** : la scène n'est téléchargée et lancée que sur un écran d'au moins 1024 px, sans
  « moins d'animations », sans mode économie de données, avec au moins 4 Go de mémoire et 4 cœurs
  quand le navigateur l'indique, et avec WebGL 2. Elle attend la fin du tracé de l'arc (2,6 s), le
  chargement complet de la page puis un moment de repos du navigateur.
- **Passage de l'arc au ruban** : fondu, seulement après le premier rendu réussi de la scène. Une
  erreur de chargement ou une perte du contexte WebGL ramène l'arc SVG.
- **Coût** : environ 240 Ko compressés de JavaScript (three + React Three Fiber), téléchargés après
  l'affichage et jamais sur mobile. Aucun calcul quand le Hero est hors de l'écran.

## 13. Étape 2e réalisée : photos, coordonnées et contrôle qualité de l'accueil

### Photos

- **Source** : quatre vidéos fournies par le salon, toutes des enregistrements d'écran TikTok
  (384 × 848 ou 576 × 1248 pixels). Les images sont choisies image par image (la plus nette d'un plan),
  recadrées sans l'interface TikTok et enregistrées dans `apps/web/src/assets/medias/`. Elles sont
  déclarées dans `apps/web/src/content/medias.ts` (clé, fichier, texte alternatif) : pour remplacer une
  photo, il suffit de remplacer le fichier en gardant la clé.
- **Uniquement des plans de dos ou de mains, sans visage.** Les plans montrant un visage ont été écartés.
  L'accord des clientes (et des parents pour les enfants) reste nécessaire avant la mise en ligne.
- **Utilisation** : Hero (onglerie, puis pédicure en deuxième vue), expertises Tresses afro, Onglerie et
  Coiffure enfants, aperçu de la galerie (trois réalisations), présentation du salon (coin d'attente).
  **Perruques n'a toujours pas de photo** : son emplacement « Photo à venir » reste en place.
- **Hero sur ordinateur : la photo occupe 50 % de la largeur au lieu des 80 % de la maquette.** Les
  sources ne font que 325 pixels de large ; étirées sur 80 % d'un écran, elles étaient floues. Avec de
  vraies photos en haute définition, il suffira de rétablir `lg:w-[80%]` dans `_home/hero-stage.tsx`.

### Coordonnées

Le numéro WhatsApp, le numéro d'appel, le quartier et le compte TikTok viennent du profil TikTok du
salon. Ils ne sont pas écrits dans le code : ils ont été saisis dans les Paramètres de la base de
développement, et la direction devra les saisir de la même façon en production. Les horaires ne sont
toujours pas connus : aucun n'est affiché.

### Performances (Lighthouse 12, mode production, médiane de trois mesures)

| Version     | Performance | Accessibilité | Bonnes pratiques | SEO  |
| ----------- | ----------- | ------------- | ---------------- | ---- |
| Mobile      | 93          | 100           | 100              | 63\* |
| Ordinateur  | 99          | 100           | 100              | 63\* |

\* Le seul point SEO en échec est voulu : la page est marquée `noindex` jusqu'à la mise en production.

La première mesure sur mobile donnait **54**. Ce qui a changé :

- **GSAP n'est plus dans le JavaScript initial.** Il ne sert qu'aux effets liés au défilement ; il est
  téléchargé au premier geste de la visiteuse (défilement, souris, toucher, clavier) par
  `src/lib/gsap-lazy.ts`. Le paquet `@gsap/react`, devenu inutile, a été retiré.
- **Le fondu du diaporama est en CSS** (opacité et lente mise au point), sans JavaScript d'animation.
- **Le diaporama démarre au premier geste**, pas pendant le chargement : rien ne change sous les yeux de
  la visiteuse tant que la page se charge.
- **La police des titres n'est plus préchargée** : ses deux fichiers (~76 Ko) passaient avant la photo
  du Hero. Elle arrive juste après, avec un repli aux mêmes proportions ; une seule mesure sur trois a
  relevé un léger décalage (CLS 0,04, sous le seuil de 0,1).
- **La photo du Hero est demandée en priorité haute.**

Les mesures varient fortement sur la machine de développement (de 53 à 93 sur mobile pour le même
code), car Docker, l'API et le serveur web tournent en même temps. À refaire sur l'hébergement réel.

## 14. Planche 04 : nouvelle référence (13 décembre 2026)

La planche `docs/maquettes/04-planche-plateforme.jpg` couvre tout le projet : les six pages
publiques (Accueil, Prestations, Galerie, **Produits**, Le salon, Contact / Réservation), la
connexion, l'espace réception et le tableau de bord de la direction. **Elle remplace les maquettes
01 à 03** quand elles divergent ; ce que la planche ne montre pas (bas de l'accueil, versions
mobiles) reprend les maquettes précédentes.

Les chiffres, tarifs, durées, produits, prénoms et statistiques de la planche sont des exemples
de mise en page : **rien n'en est recopié**. Tout vient des Paramètres et des données saisies par le
salon.

### Accueil aligné sur la planche

- Menu : **Produits** ajouté entre Prestations et Galerie (page en préparation).
- En-tête : bouton « Réserver » **doré** (texte blanc sur `gold-deep`, contraste 5,3).
- Barre du haut : l'adresse complète (« Angré CHU, Cocody, Abidjan ») ; le quartier seul sur mobile.
- Hero : surtitre « Salon de beauté », boutons « Découvrir nos prestations » et « Réserver sur
  WhatsApp » côte à côte, **portrait de cliente en tresses** à droite (46 % de la largeur, à cause de la
  définition des photos). Une seule vue : le diaporama reste prêt si une seconde photo est ajoutée
  dans `_home/hero-slides.ts`.
- **Réassurance juste sous le Hero**, avec les quatre libellés de la planche.
- « Nos expertises beauté », puis **« Un salon pensé pour votre bien-être »** (bandeau sable, photo
  de l'intérieur à gauche). La citation des maquettes précédentes est retirée.
- Une même photo n'apparaît pas deux fois dans le haut de page : la carte Tresses afro et l'aperçu
  de la galerie ont été réattribués.

## 15. Page Prestations et catalogue (13 décembre 2026)

**Page publique** (planche 04) : titre « Nos prestations » et sa phrase, filtres en pastilles
(Toutes, Tresses afro, Perruques, Onglerie, Enfants), puis une carte par famille : photo, nom,
description, « À partir de… » (plus petit tarif saisi), étendue des durées et bouton « Réserver ».
Sous les cartes, **le détail des tarifs**, prestation par prestation, chacune avec son propre lien de
réservation.

- Deux colonnes de cartes sur mobile, comme la planche ; quatre sur ordinateur.
- Une famille choisie s'affiche avec sa carte à gauche et ses tarifs à droite. Le filtre suit
  l'ancre de l'adresse : `/prestations#onglerie` (les cartes de l'accueil y mènent).
- « Réserver » ouvre WhatsApp avec un message qui **nomme la prestation** (« … pour : Pose de gel
  (Onglerie) »), ou la page Contact si le numéro n'est pas renseigné.
- Tarif selon son mode : prix fixe, « À partir de », fourchette, « Sur devis ».
- **Rien n'est inventé** : sans prestation saisie, la carte indique « Tarifs sur demande, selon votre
  projet » et n'affiche ni prix ni durée. Les exemples de la planche (5 000 F, 1 h – 4 h…) ne sont pas
  repris.
- Si l'API ne répond pas, les quatre familles restent présentées, sans tarif.

**Gestion** : rubrique **Prestations** dans l'espace de la direction (création et modification des
familles et prestations) et, en lecture seule, dans celui de la réception. Les quatre familles des
maquettes sont créées par une migration, sans description ni tarif ; tout est modifiable. Une
modification de tarif garde l'avant et l'après dans le journal d'audit.

**Écart à connaître** : la planche écrit les montants « 5 000 F » ; le site écrit « 5 000 FCFA », plus
explicite pour une devise imposée par le cahier des charges.

## 16. Page Galerie (13 décembre 2026)

**Planche 04** : titre « Galerie beauté », phrase d'accroche, filtres en pastilles (les mêmes que
Prestations), grille de réalisations.

- **Grille maçonnée** : chaque photo garde son format (deux colonnes sur mobile, trois sur
  ordinateur), au lieu de cases toutes identiques qui recadreraient les coiffures.
- **Agrandissement** au clic : famille, numéro, description ; « Précédente » / « Suivante », flèches
  du clavier, Échap pour fermer, retour sur la photo d'origine. Hauteur limitée, car les images
  viennent de vidéos et deviennent floues si on les agrandit trop.
- **Filtre dans l'adresse** : `/galerie#onglerie` ouvre la page déjà filtrée ; une famille sans photo
  (Perruques pour l'instant) affiche « Photos à venir » et renvoie vers ses prestations.
- **Appel final** : « Une coiffure vous plaît ? », bouton WhatsApp.
- Pastilles et filtre par ancre sont désormais **partagés** avec la page Prestations
  (`_components/filter-chips.tsx`, `lib/use-hash-filter.ts`).

**Photos** : les sept réalisations tirées des vidéos, dont une nouvelle (vanilles, de dos). Elles sont
listées dans `src/content/gallery.ts`. Les photos de l'intérieur du salon n'y figurent pas : elles
iront sur la page « Le salon ». L'ajout de photos depuis l'espace de gestion demandera un stockage de
fichiers ; il est prévu plus tard.

## 17. Page Le salon (13 décembre 2026)

**Planche 04** : titre « Le salon » et sa phrase, photo du lieu, « Notre univers » avec ses trois
valeurs (Confort, Hygiène, Professionnalisme), « Notre équipe ». Textes repris de la planche.

- **Trois photos au lieu d'une grande** : la planche montre une photo panoramique ; nos images de
  l'intérieur viennent des vidéos (portrait, basse définition) et seraient floues agrandies. Elles
  sont donc présentées côte à côte, à leur taille réelle, avec leur légende (onglerie, pédicure, coin
  détente). Sur mobile : la première en largeur, les deux autres dessous.
- **Notre équipe** : emplacement « Photo à venir » tant qu'il n'y a pas de photo de l'équipe (avec
  son accord). Aucun prénom ni chiffre.
- **Ajout** : « Venez nous rendre visite » avec l'adresse saisie dans les paramètres, le bouton de
  réservation et « Itinéraire » si un lien Google Maps est renseigné.
- Mobile : « Profession-nalisme » se coupe proprement dans sa petite carte.

## 18. Contact et demande de rendez-vous (13 décembre 2026)

**Page Contact (planche 04)** : « Contactez-nous » et sa phrase, liste WhatsApp (réponse rapide),
Téléphone (nous appeler), Adresse et Horaires, chacune n'apparaissant que si l'information est
saisie dans les Paramètres. À côté, une carte « Ouvrir le plan » qui ouvre Google Maps (lien saisi, ou
recherche de l'adresse) : pas de carte intégrée, qui chargerait un service tiers à chaque visite.

**Prendre rendez-vous** (le bouton de la planche devient un formulaire sur la même page) :
prénom, nom facultatif, téléphone, prestation (familles et prestations saisies, ou « je ne sais pas
encore »), date souhaitée, moment de la journée, message.

- **Aucune disponibilité affichée, aucun créneau promis.** La demande est enregistrée au statut
  « demandé », sans heure ; l'écran de confirmation le dit : « Ce n'est pas encore un rendez-vous
  confirmé ». Une référence est donnée (RDV-2026-00001), puis le bouton « Envoyer sur WhatsApp »
  ouvre la conversation avec le salon, récapitulatif prérempli. Sans numéro WhatsApp saisi, pas de
  bouton.
- **Fiche cliente sans doublon** : retrouvée par son numéro (normalisé +225…), créée sinon ; un
  formulaire public ne modifie jamais une fiche existante, et la réponse est la même dans les deux
  cas (rien ne révèle qu'un numéro est connu).
- **Protections** : jeton CSRF, champ piège anti-robots, 5 envois par quart d'heure et par adresse
  IP (`PUBLIC_FORM_RATE_LIMIT`), date entre aujourd'hui (fuseau du salon) et six mois.
- **Traces** : journal d'audit (action publique, sans auteur), notification pour la réception, lien
  WhatsApp conservé.

**Espaces de gestion** : rubrique « Demandes » (réception et direction) : qui a demandé quoi,
quand, avec appel ou réponse WhatsApp en un geste. La confirmation d'un créneau se fera dans le
planning de l'espace réception.

**Modèle de données** : colonne `appointments.requestedLabel` pour une demande portant sur une
famille sans prestation précise (le catalogue peut être vide).

## 19. Produits, panier et commande (14 décembre 2026)

**Page Produits (planche 04)** : « Nos produits » et sa phrase, pastilles « Tout » puis une par
catégorie (lien direct `/produits#slug`), cartes produit : visuel, nom, description courte, prix,
bouton doré « Ajouter » qui devient un sélecteur de quantité (1 à 20). Un produit épuisé reste
visible mais n'est plus commandable. La barre « Panier (n) · total · Commander sur WhatsApp » de la
planche apparaît en bas d'écran dès le premier article.

- **Aucun produit inventé** : le catalogue est vide tant que le salon ne l'a pas saisi ; la page dit
  alors « La boutique arrive bientôt » avec un bouton de contact.
- **Visuels** : emplacement « Photo à venir » au nom du produit. L'ajout de photos demande un
  stockage de fichiers, prévu plus tard.
- **Panier** : gardé dans le navigateur (identifiants et quantités seulement). Prix et disponibilité
  viennent toujours du catalogue affiché, et le serveur les relit à la commande.
- **Commande** : récapitulatif modifiable, prénom, nom facultatif, téléphone, précision ; retrait au
  salon, ou livraison seulement si elle est activée dans les Paramètres (frais saisis, sinon « à
  convenir »). La commande est enregistrée (CMD-2026-00001) au statut « en attente », puis
  « Envoyer sur WhatsApp » ouvre la conversation avec le détail. Le texte précise que le salon
  confirme la disponibilité avant tout paiement : aucune fausse confirmation.
- **Stock** : non réservé à la commande ; il le sera à la confirmation par le salon (étape
  réception).

**Espaces de gestion** :
- « Produits » : catégories, produits (prix de vente, prix d'achat visible par la direction seule,
  suivi du stock, alerte stock bas, visibilité), mouvements de stock (entrée, perte avec motif,
  inventaire). La réception consulte le catalogue et saisit les mouvements, sans modifier les prix.
- « Commandes » : commandes reçues du site, avec appel et réponse WhatsApp.

## 20. Connexion (14 décembre 2026)

**Écran de la planche 04** : à gauche, l'intérieur du salon sous un voile crème, le logotype,
« Management » et « Gérez votre salon en toute simplicité. » ; à droite, la carte « Connexion »
(« Accédez à votre espace de gestion. »), champs avec pictogrammes, bouton « Se connecter » brun.
Sur mobile, la signature passe au-dessus de la carte. La page d'activation de compte reprend le même
cadre.

Écarts assumés avec la planche :

- **« Adresse e-mail »** au lieu de « Email ou identifiant » : la connexion se fait par e-mail
  seulement ; promettre un identifiant serait faux.
- **« Se souvenir de moi » fonctionne réellement.** Décoché (par défaut, comme sur la planche) :
  cookies effacés à la fermeture du navigateur, session de 12 h renouvelée à l'usage. Coché : session
  de 14 jours. Une phrase conseille de le laisser décoché sur un ordinateur partagé (poste d'accueil).
- **« Mot de passe oublié ? »** n'envoie pas d'e-mail (le salon n'a pas d'envoi d'e-mails) : il
  explique qu'un lien se demande à la direction, qui le crée depuis l'écran Équipe.
- **Œil du mot de passe** : affiche ou masque la saisie, annoncé aux lecteurs d'écran.
- Lien « Retour au site » et mention « Accès réservé à l'équipe du salon » sous la carte.

## 21. Espaces de gestion : menu latéral et accueil du jour (14 décembre 2026)

**Cadre de la planche 04** pour la réception et la direction : menu latéral brun foncé (`espresso`),
logotype clair, rôle en petites capitales dorées, rubriques avec pictogrammes, rubrique active sur
fond doré. En bas : « Mon compte » et « Se déconnecter ». En haut à droite, l'initiale et le nom de la
personne connectée. Sur mobile, le menu s'ouvre en tiroir (Échap ou clic à côté pour fermer).

- **Seules les rubriques qui fonctionnent apparaissent.** Planning, Encaissements, Rapports et
  Clientes, visibles sur la planche, s'ajouteront quand leurs écrans existeront ; pas de faux liens,
  pas de fausse recherche ni de cloche de notifications.
- **Accueil « Bonjour, Awa »** : date du jour dans le fuseau du salon, quatre indicateurs calculés à
  partir de la base (clientes reçues, rendez-vous, commandes à traiter, demandes à rappeler) et la
  liste « Rendez-vous du jour » (heure, cliente, prestation, statut coloré). La planche montre
  « Encaissements » : la caisse n'existe pas encore, la carte est remplacée par les demandes à
  rappeler plutôt que d'afficher un montant inventé.
- Sur mobile, les indicateurs passent en deux colonnes.
- La patronne a le même accueil en attendant son tableau de bord (chiffre d'affaires, statistiques).

**Rendez-vous** : planning d'une journée (veille, lendemain, retour à aujourd'hui, choix d'une date),
heure de début et de fin, pastille de statut, boutons du parcours (Arrivée → Commencer → Terminer ;
Absente ; Annuler avec motif obligatoire). « Nouveau rendez-vous » pour les prises par téléphone,
sur place ou par message. Dans « Demandes », « Planifier » saisit le créneau convenu avec la cliente
et « Refuser » clôt la demande avec un motif. Rien n'est envoyé à la cliente automatiquement : un
message rappelle de lui confirmer le créneau.

**Tableau de bord de la patronne** : sous l'activité du jour, « Activité du salon » sur 7, 30 ou
90 jours : prestations terminées, clientes reçues, commandes reçues (avec le montant commandé,
présenté comme tel), annulations et absences, demandes du site, nouvelles clientes ; colonnes des
rendez-vous terminés par jour (une seule série, or du salon, valeur au survol, tableau pour les
lecteurs d'écran) ; prestations les plus réalisées ; produits sous leur seuil d'alerte. Le chiffre
d'affaires encaissé est annoncé comme « disponible avec la caisse » : aucun montant estimé.

**Photo de l'équipe** (page Le salon) : tirée de la vidéo fournie, deux membres de l'équipe de dos
nouant leur tablier rose ; aucun visage visible, interface TikTok écartée au recadrage.

## 22. Caisse (14 décembre 2026)

La planche 04 ne montre pas d'écran de caisse : celui-ci reprend le langage des espaces de gestion
(fond crème, cartes blanches à bord fin, chiffres en Cormorant, actions brun espresso) sans rien y
ajouter de décoratif. C'est un écran de comptoir, utilisé vite et souvent.

- **Une journée à la fois**, comme le planning : veille, lendemain, calendrier. En tête, un seul
  grand chiffre, le **net encaissé** (reçu moins rendu), puis le détail par moyen de paiement.
- **Deux listes séparées** : les tickets (ce qui est vendu, avec son statut « À payer », « Payé en
  partie », « Payé », « Remboursé ») et les mouvements d'argent (encaissements, acomptes,
  remboursements). Une vente n'est pas de l'argent reçu : l'écran ne mélange jamais les deux.
- **Rien ne s'efface** : une saisie annulée reste à sa place, barrée, avec son motif en rouge.
  Un remboursement s'affiche avec un signe moins et en rouge.
- **Ticket** : prestations au prix réellement facturé (prérempli avec le tarif du catalogue),
  produits au prix du catalogue avec le stock disponible, remise, acomptes déduits, puis
  encaissement immédiat (total proposé, montant inférieur = paiement partiel) ou plus tard.
- **Depuis le planning**, chaque rendez-vous propose « Acompte » avant la prestation et
  « Encaisser » une fois la cliente arrivée ; la ligne affiche ensuite l'acompte et le ticket.
- **Moyens de paiement** : aucun n'est prédéfini ; la direction les saisit dans Paramètres
  (espèces, Wave, Orange Money…). Tant qu'il n'y en a pas, la caisse le dit et renvoie vers
  Paramètres.
- **Tableau de bord** : la carte « Encaissé aujourd'hui » rejoint l'accueil du jour (planche 04) ;
  la synthèse affiche le chiffre d'affaires encaissé en tête, et le graphique par jour bascule
  entre « Encaissé » et « Terminés » (une seule série et une seule échelle à la fois).

## 23. Clôture de caisse (14 décembre 2026)

- **Où** : bouton discret « Clôturer la journée » à côté de « Nouveau ticket », dans la Caisse. Pas
  d'écran à part : la clôture est le dernier geste de la journée de caisse.
- **Fenêtre** : deux saisies seulement (fond de caisse du matin, espèces comptées). Le calcul se lit
  sous les yeux, comme un ticket : fond, espèces du jour (reçues − rendues), **espèces attendues**,
  puis l'**écart** en vert s'il est nul, en rouge sinon. Le champ « Note » devient « Explication de
  l'écart », obligatoire dès qu'il y a un écart.
- **Seules les espèces se comptent** : le mobile money, la carte et les virements laissent une
  trace chez l'opérateur ; la phrase le rappelle pour éviter qu'on cherche à « compter » Wave.
- **Journée close** : un bandeau sable remplace le bouton (heure, personne, fond, attendu, compté,
  écart, explication) ; « Nouveau ticket » est grisé, Encaisser, Rembourser et Annuler disparaissent.
  La réception ne voit les montants d'une clôture que le jour même.

## 24. Fiches clientes (14 décembre 2026)

- **Liste** : une seule recherche (prénom, nom, e-mail ou numéro, dès 4 chiffres), une ligne par
  cliente avec numéro et dernière visite. Pas de filtres : à l'accueil, on cherche une personne, on
  ne fait pas d'analyse.
- **Création** : avant d'enregistrer, les fiches qui se ressemblent sont proposées dans la fenêtre
  (« même numéro », « même e-mail », « nom proche »), amenées à l'écran avec le focus. Même numéro :
  la création est bloquée, on ouvre la fiche existante. Nom proche : « Créer quand même » reste
  possible (deux Awa Koné peuvent exister).
- **Fiche** : coordonnées et notes internes à gauche (ce qu'on consulte en recevant la cliente),
  chiffres puis historique à droite (rendez-vous, tickets, commandes). Le « reste à payer » passe en
  rouge seulement s'il existe.
- **Fusion** : bouton discret, motif obligatoire, phrase qui dit ce qui va se passer et que c'est
  définitif ; bouton rouge. La fiche absorbée reste consultable avec un bandeau qui renvoie vers la
  fiche gardée.
- Dans le planning, le nom de la cliente mène à sa fiche.

## 25. Personnel et attribution des rendez-vous (14 décembre 2026)

- **Deux rubriques distinctes** dans le menu de la direction : « Personnel » (les personnes qui
  réalisent les prestations, qu'elles aient un compte ou non) et « Comptes » (les accès de connexion,
  nouvelle icône en clé). Une coiffeuse n'a pas besoin de compte pour figurer au planning.
- **Couleurs du planning** : 8 teintes sourdes tirées de la palette du site (cuivre, olive, prune,
  océan, ocre, rose, ardoise, sauge), lisibles sur le crème. Chaque teinte porte un nom, et le
  sélecteur indique qui l'utilise déjà. La pastille est **toujours accompagnée du nom** : la couleur
  n'est jamais la seule information.
- **Fiche** : une ligne par personne (pastille, nom, poste, téléphone, rendez-vous à venir) ; les
  absences à venir apparaissent en étiquettes sable sous la ligne, avec « Retirer ». Les anciennes
  employées passent dans une liste à part, plus discrète.
- **Absence** : la réception peut la signaler. Si la personne avait déjà des rendez-vous ces jours-là,
  un message liste leurs références pour qu'on les confie à quelqu'un d'autre ; rien n'est déplacé
  automatiquement.
- **Planning** : « Qui s'en occupe » dans la création et la planification ; dans chaque ligne, une
  liste discrète (sans cadre tant qu'on ne la survole pas) pour attribuer ou changer la personne. Un
  refus (chevauchement, absence) s'affiche juste en dessous, avec l'heure et la référence du
  rendez-vous en place. Filtres au-dessus de la liste : tout le monde, une personne, ou « Pas encore
  attribués ».
## 26. Suivi des commandes (14 décembre 2026)

- **Deux onglets** : « À traiter » et « Historique (60 jours) ». Une commande remise mais pas
  entièrement payée (paiement à la livraison, solde) reste dans « À traiter » jusqu'au solde.
- **Une ligne par commande** : nom, statut en pastille (mêmes teintes que le planning : sable pour
  « À confirmer », vert pour « Confirmée » et « Remise », doré pour « Prête », rouge pour
  « Annulée »), articles, retrait ou livraison, total, état du règlement et reste à payer en rouge.
- **Actions dans l'ordre du parcours**, seules celles qui ont un sens à l'étape en cours :
  Confirmer → Marquer prête → Remise (ou « Livrée ») ; Encaisser dès la confirmation ; Annuler avec
  motif tant que rien n'est remis. Le message WhatsApp proposé change selon l'étape (confirmée,
  prête à retirer, en livraison).
- La caisse du jour affiche le numéro de commande à côté de chaque encaissement concerné.

## 27. Visuels d'illustration (15 décembre 2026)

- **Photos libres** d'Unsplash et de Pexels (licences gratuites, usage commercial permis), en
  attendant les photos du salon. Téléchargées dans `apps/web/public/images/`, redimensionnées ; rien
  n'est chargé depuis un site extérieur.
- **Registre unique** : `apps/web/src/content/images.ts` (source, auteur, licence). Remplacer une
  image = changer une ligne de ce fichier.
- **Mention « Visuel d'illustration »** sur chaque photo de personne : ni cliente ni employée du
  salon. Enfants : uniquement de dos ou en détail. Aucune photo de produit ; les produits ont une
  vignette dessinée (initiale sur fond sable).
- Les vraies photos du salon (intérieur, coin attente, connexion) et la photo de l'équipe sont
  gardées.

## 28. 3D et mouvement de l'accueil (15 décembre 2026)

> **18 décembre 2026 : la tresse d'or a été retirée du Hero à la demande de la propriétaire**, qui ne
> l'aimait pas ; l'anneau l'avait été le 16. Le site n'a plus de 3D (three.js et React Three Fiber
> désinstallés). Seules les transitions GSAP ci-dessous restent. Le reste de cette section est
> conservé comme historique.

- **« Tresse d'or »** (Hero) : trois brins tressés en métal champagne tenus par deux bagues. Rotation
  lente sur son axe, inclinaison vers le pointeur, quart de tour de plus au défilement. Verticale
  entre le texte et la photo à partir de 1280 px, jamais sur un visage ; couchée au-dessus du titre en
  dessous. L'arc doré de la planche reste, en simple dessin.
- ~~Anneau d'or autour du bouton « Réserver » de l'appel final~~ : retiré le 16 décembre 2026 à la
  demande de la propriétaire, qui ne l'aimait pas. Le bouton est seul.
- **Toujours une image d'abord** : une image fixe de même géométrie (tresse générée par
  `apps/web/scripts/braid-poster.mjs`) s'affiche tout de suite ; la 3D la remplace par un fondu après
  son premier rendu.
- **Quand la 3D se charge** : grand écran, une fois la page chargée et au repos ; ailleurs, au
  premier geste. Jamais avec « moins d'animations », en
  économie de données, sur un appareil modeste, sans WebGL 2 ou en rendu logiciel. Rendu suspendu
  hors écran.
- **Transitions GSAP**, une fois chacune : photos qui se découvrent de bas en haut en se posant (salon,
  galerie, réservation) ; deux fils d'or qui se tracent au défilement entre les sections ; fond qui
  passe du crème au champagne en approchant de l'appel à la réservation.

## 29. Accueil réordonné (15 décembre 2026)

Revue faite avec Beauty Supply Cosmetics comme référence commerciale : on reprend sa façon de
présenter (univers en grandes photos, sélections en rangée, contenus éditoriaux, réassurance), pas
son identité (prune, Fraunces, bandeau de marques, newsletter).

Ordre visé : Hero 3D · Nos univers · Nos incontournables · Le salon · Galerie · Boutique ·
Réassurance et infos pratiques · Réservation et contact.

- **Nos univers** : quatre grandes tuiles portrait, nom en serif italique, barre « Découvrir ». Sur
  mobile et tablette, rangée qui défile au doigt, la tuile suivante dépasse.
- **Nos incontournables** : rangée de cartes (photo, famille, nom, durée, tarif, « Réserver » sur
  WhatsApp avec la prestation déjà nommée). Flèches sur ordinateur.
  - La sélection suit l'ordre d'affichage du catalogue (première prestation de chaque famille, puis la
    deuxième…). **Aucun badge « best-seller »** : le site ne connaît pas les ventes.
  - Catalogue vide ou API indisponible : les quatre familles avec « Tarif sur demande » et
    « Demander un tarif ». Aucun prix inventé.
  - Photos prises dans la galerie, famille par famille, sans répéter celles de l'aperçu de galerie.
- Piège corrigé : le texte masqué « (ouvre WhatsApp) » des boutons sortait de la rangée défilante et
  élargissait la page ; la rangée est désormais le repère de positionnement.
- **Votre rendez-vous en 4 étapes** (sous « Le salon ») : Choisissez, Écrivez-nous, Nous confirmons,
  Profitez. Chiffres en serif italique dorés sur filet, sans photo, pour varier le rythme après les
  grandes images. Chaque étape décrit ce que font vraiment le site et la réception.
- **Galerie** : reste « Inspirations » ; pas d'« avant / après » tant qu'il n'y a pas de vraies
  photos du salon.
- **Boutique** : un bloc parmi d'autres (ambiance + texte). Produits réels du catalogue (vignette
  dessinée) s'il y en a, sinon l'annonce de l'ouverture de la boutique. Aucun faux produit.
- **Infos pratiques** (sous la bande de réassurance) : adresse et itinéraire, horaires avec l'état
  « ouvert / fermé », téléphone et WhatsApp. Chaque colonne n'apparaît que si elle est renseignée.
  Les moyens de paiement ne sont pas affichés : l'API publique ne les expose pas, et on ne touche pas
  à l'API pour cette revue.
- **Réservation** : sous le bouton, « Vous préférez appeler ? » avec le numéro du salon s'il existe.

## 30. Deuxième revue d'après Beauty Supply Cosmetics (15 décembre 2026)

Audit du site en ligne face à la référence, puis corrections dans l'ordre validé.

- **Hero, un seul sujet** : sur grand écran, la tresse d'or ne flotte plus entre le texte et la
  photo avec une ombre « au sol ». Elle se tient sur la couture entre le crème et le portrait
  (centre à 54 % de la largeur), plus grande, avec une ombre portée sur la photo. Elle fait face au
  regard du premier portrait et reste à gauche des visages des deux autres vues.
- **Diaporama sans cadre vide** : une photo « lazy » masquée ne se télécharge pas. Les vues
  suivantes partent donc au premier geste, et le diaporama ne bascule que vers une photo déjà
  arrivée. Chaque vue a un aperçu flou intégré à la page.
- **Mobile** : « Découvrir nos prestations » revient sous le bouton de réservation ; la barre du
  haut affiche la rue et le quartier, sans la ville.
- **Fin de la répétition** : tant que moins de trois prestations ont un tarif chiffré, « Nos
  incontournables » n'apparaît pas. Les tuiles « Nos univers » portent le plus petit tarif de leur
  famille (« À partir de… »), « Sur devis » ou « Tarif sur demande ».
- **Réassurance concrète** : les quatre qualités générales de la planche (« Expertise
  professionnelle »…) cèdent la place à des engagements vérifiables : réponse sur WhatsApp (si le
  numéro est saisi), rendez-vous confirmé par le salon, paiement sur place avec les moyens de
  paiement actifs (leur nom seulement, désormais exposé par l'API publique), les quatre savoir-faire.

## 31. Hero « The Art of Hair » (22 décembre 2026)

Proposition A validée par la propriétaire : une affiche de campagne plutôt qu'une page en deux
colonnes. Le titre reste « Investissez dans vos cheveux. ».

- **Trois plans** :
  1. un fond de studio champagne (dégradé CSS, rien à télécharger) ;
  2. le grand mot « The Art of Hair » en Cormorant doré, décoratif (`aria-hidden`) ;
  3. le modèle détouré, dont les tresses passent devant les lettres.

  Le titre, l'accroche et les boutons restent au premier plan, en bas à gauche.
- **Photo** : Good Faces, Unsplash (photo `Tp6WUy93oqQ`, licence Unsplash gratuite). Elle est
  marquée « Visuel d'illustration » dans la légende façon magazine.
- **Détourage reproductible** : `apps/web/scripts/hero-cutout.mjs`.
  - Le fond de studio est modélisé, puis les pixels de fond sont rendus transparents.
  - La couleur du fond est retirée des bords pour éviter un halo.
  - L'ombre portée est effacée.
  - Les mèches coupées par le bord de la photo s'estompent.
  - L'étalonnage est légèrement réchauffé.

  Pour remplacer la photo, relancer le script sur une nouvelle photo de studio à fond uni.
- **Relief sans 3D** :
  - À la souris (ordinateur) : les plans se décalent de 4, 10 et 18 px selon leur profondeur,
    sans bibliothèque.
  - Au défilement : le mot monte plus vite que le modèle et un voile noir profond assombrit la
    scène (GSAP, chargé au premier geste).
  - Avec « moins d'animations », rien ne bouge.
- **Ouverture en CSS** : le modèle se pose comme une mise au point (1,6 s), puis le mot, le titre et
  les boutons apparaissent. Le texte est rendu côté serveur.
- **Retiré du Hero** : le diaporama, les deux colonnes et l'arc doré
  (`hero-stage.tsx`, `hero-slides.ts`, `hero-ribbon.tsx`). Les trois anciennes photos du Hero restent
  dans le registre des images.
- **Poids** : le modèle est servi en WebP, 85 Ko sur mobile et 195 Ko sur grand écran.

**Retour de la propriétaire (22 décembre 2026)** : « on ne voit pas l'écriture et il n'y a aucune
expérience 3D ».

- **Mot lisible** : une copie du mot, en simple filet d'or, passe devant le modèle. Les lettres
  pleines restent derrière les tresses et le contour reste lisible par-dessus : « Hair » se lit en
  entier, et le modèle paraît pris entre deux plans.
- **Relief sur tous les écrans** : les plans pivotent en perspective (jusqu'à 5°) et se décalent
  (jusqu'à 30 px) selon leur profondeur. Ils suivent la souris, le doigt sur la photo ou
  l'inclinaison du téléphone, là où le navigateur la donne sans demander d'autorisation. Sans
  geste, un lent mouvement continu (7 à 9 s) garde la scène vivante. Le calcul ne tourne que
  quand le Hero est à l'écran.