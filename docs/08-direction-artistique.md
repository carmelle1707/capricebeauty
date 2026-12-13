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

## 13. Ã‰tape 2e rÃ©alisÃ©e : photos, coordonnÃ©es et contrÃ´le qualitÃ© de l'accueil

### Photos

- **Source** : quatre vidÃ©os fournies par le salon, toutes des enregistrements d'Ã©cran TikTok
  (384 Ã— 848 ou 576 Ã— 1248 pixels). Les images sont choisies image par image (la plus nette d'un plan),
  recadrÃ©es sans l'interface TikTok et enregistrÃ©es dans `apps/web/src/assets/medias/`. Elles sont
  dÃ©clarÃ©es dans `apps/web/src/content/medias.ts` (clÃ©, fichier, texte alternatif) : pour remplacer une
  photo, il suffit de remplacer le fichier en gardant la clÃ©.
- **Uniquement des plans de dos ou de mains, sans visage.** Les plans montrant un visage ont Ã©tÃ© Ã©cartÃ©s.
  L'accord des clientes (et des parents pour les enfants) reste nÃ©cessaire avant la mise en ligne.
- **Utilisation** : Hero (onglerie, puis pÃ©dicure en deuxiÃ¨me vue), expertises Tresses afro, Onglerie et
  Coiffure enfants, aperÃ§u de la galerie (trois rÃ©alisations), prÃ©sentation du salon (coin d'attente).
  **Perruques n'a toujours pas de photo** : son emplacement Â« Photo Ã  venir Â» reste en place.
- **Hero sur ordinateur : la photo occupe 50 % de la largeur au lieu des 80 % de la maquette.** Les
  sources ne font que 325 pixels de large ; Ã©tirÃ©es sur 80 % d'un Ã©cran, elles Ã©taient floues. Avec de
  vraies photos en haute dÃ©finition, il suffira de rÃ©tablir `lg:w-[80%]` dans `_home/hero-stage.tsx`.

### CoordonnÃ©es

Le numÃ©ro WhatsApp, le numÃ©ro d'appel, le quartier et le compte TikTok viennent du profil TikTok du
salon. Ils ne sont pas Ã©crits dans le code : ils ont Ã©tÃ© saisis dans les ParamÃ¨tres de la base de
dÃ©veloppement, et la direction devra les saisir de la mÃªme faÃ§on en production. Les horaires ne sont
toujours pas connus : aucun n'est affichÃ©.

### Performances (Lighthouse 12, mode production, mÃ©diane de trois mesures)

| Version     | Performance | AccessibilitÃ© | Bonnes pratiques | SEO  |
| ----------- | ----------- | ------------- | ---------------- | ---- |
| Mobile      | 93          | 100           | 100              | 63\* |
| Ordinateur  | 99          | 100           | 100              | 63\* |

\* Le seul point SEO en Ã©chec est voulu : la page est marquÃ©e `noindex` jusqu'Ã  la mise en production.

La premiÃ¨re mesure sur mobile donnait **54**. Ce qui a changÃ© :

- **GSAP n'est plus dans le JavaScript initial.** Il ne sert qu'aux effets liÃ©s au dÃ©filement ; il est
  tÃ©lÃ©chargÃ© au premier geste de la visiteuse (dÃ©filement, souris, toucher, clavier) par
  `src/lib/gsap-lazy.ts`. Le paquet `@gsap/react`, devenu inutile, a Ã©tÃ© retirÃ©.
- **Le fondu du diaporama est en CSS** (opacitÃ© et lente mise au point), sans JavaScript d'animation.
- **Le diaporama dÃ©marre au premier geste**, pas pendant le chargement : rien ne change sous les yeux de
  la visiteuse tant que la page se charge.
- **La police des titres n'est plus prÃ©chargÃ©e** : ses deux fichiers (~76 Ko) passaient avant la photo
  du Hero. Elle arrive juste aprÃ¨s, avec un repli aux mÃªmes proportions ; une seule mesure sur trois a
  relevÃ© un lÃ©ger dÃ©calage (CLS 0,04, sous le seuil de 0,1).
- **La photo du Hero est demandÃ©e en prioritÃ© haute.**

Les mesures varient fortement sur la machine de dÃ©veloppement (de 53 Ã  93 sur mobile pour le mÃªme
code), car Docker, l'API et le serveur web tournent en mÃªme temps. Ã€ refaire sur l'hÃ©bergement rÃ©el.

## 14. Planche 04 : nouvelle rÃ©fÃ©rence (13 dÃ©cembre 2026)

La planche `docs/maquettes/04-planche-plateforme.jpg` couvre tout le projet : les six pages
publiques (Accueil, Prestations, Galerie, **Produits**, Le salon, Contact / RÃ©servation), la
connexion, l'espace rÃ©ception et le tableau de bord de la direction. **Elle remplace les maquettes
01 Ã  03** quand elles divergent ; ce que la planche ne montre pas (bas de l'accueil, versions
mobiles) reprend les maquettes prÃ©cÃ©dentes.

Les chiffres, tarifs, durÃ©es, produits, prÃ©noms et statistiques de la planche sont des exemples
de mise en page : **rien n'en est recopiÃ©**. Tout vient des ParamÃ¨tres et des donnÃ©es saisies par le
salon.

### Accueil alignÃ© sur la planche

- Menu : **Produits** ajoutÃ© entre Prestations et Galerie (page en prÃ©paration).
- En-tÃªte : bouton Â« RÃ©server Â» **dorÃ©** (texte blanc sur `gold-deep`, contraste 5,3).
- Barre du haut : l'adresse complÃ¨te (Â« AngrÃ© CHU, Cocody, Abidjan Â») ; le quartier seul sur mobile.
- Hero : surtitre Â« Salon de beautÃ© Â», boutons Â« DÃ©couvrir nos prestations Â» et Â« RÃ©server sur
  WhatsApp Â» cÃ´te Ã  cÃ´te, **portrait de cliente en tresses** Ã  droite (46 % de la largeur, Ã  cause de la
  dÃ©finition des photos). Une seule vue : le diaporama reste prÃªt si une seconde photo est ajoutÃ©e
  dans `_home/hero-slides.ts`.
- **RÃ©assurance juste sous le Hero**, avec les quatre libellÃ©s de la planche.
- Â« Nos expertises beautÃ© Â», puis **Â« Un salon pensÃ© pour votre bien-Ãªtre Â»** (bandeau sable, photo
  de l'intÃ©rieur Ã  gauche). La citation des maquettes prÃ©cÃ©dentes est retirÃ©e.
- Une mÃªme photo n'apparaÃ®t pas deux fois dans le haut de page : la carte Tresses afro et l'aperÃ§u
  de la galerie ont Ã©tÃ© rÃ©attribuÃ©s.

## 15. Page Prestations et catalogue (13 dÃ©cembre 2026)

**Page publique** (planche 04) : titre Â« Nos prestations Â» et sa phrase, filtres en pastilles
(Toutes, Tresses afro, Perruques, Onglerie, Enfants), puis une carte par famille : photo, nom,
description, Â« Ã€ partir deâ€¦ Â» (plus petit tarif saisi), Ã©tendue des durÃ©es et bouton Â« RÃ©server Â».
Sous les cartes, **le dÃ©tail des tarifs**, prestation par prestation, chacune avec son propre lien de
rÃ©servation.

- Deux colonnes de cartes sur mobile, comme la planche ; quatre sur ordinateur.
- Une famille choisie s'affiche avec sa carte Ã  gauche et ses tarifs Ã  droite. Le filtre suit
  l'ancre de l'adresse : `/prestations#onglerie` (les cartes de l'accueil y mÃ¨nent).
- Â« RÃ©server Â» ouvre WhatsApp avec un message qui **nomme la prestation** (Â« â€¦ pour : Pose de gel
  (Onglerie) Â»), ou la page Contact si le numÃ©ro n'est pas renseignÃ©.
- Tarif selon son mode : prix fixe, Â« Ã€ partir de Â», fourchette, Â« Sur devis Â».
- **Rien n'est inventÃ©** : sans prestation saisie, la carte indique Â« Tarifs sur demande, selon votre
  projet Â» et n'affiche ni prix ni durÃ©e. Les exemples de la planche (5 000 F, 1 h â€“ 4 hâ€¦) ne sont pas
  repris.
- Si l'API ne rÃ©pond pas, les quatre familles restent prÃ©sentÃ©es, sans tarif.

**Gestion** : rubrique **Prestations** dans l'espace de la direction (crÃ©ation et modification des
familles et prestations) et, en lecture seule, dans celui de la rÃ©ception. Les quatre familles des
maquettes sont crÃ©Ã©es par une migration, sans description ni tarif ; tout est modifiable. Une
modification de tarif garde l'avant et l'aprÃ¨s dans le journal d'audit.

**Ã‰cart Ã  connaÃ®tre** : la planche Ã©crit les montants Â« 5 000 F Â» ; le site Ã©crit Â« 5 000 FCFA Â», plus
explicite pour une devise imposÃ©e par le cahier des charges.

## 16. Page Galerie (13 dÃ©cembre 2026)

**Planche 04** : titre Â« Galerie beautÃ© Â», phrase d'accroche, filtres en pastilles (les mÃªmes que
Prestations), grille de rÃ©alisations.

- **Grille maÃ§onnÃ©e** : chaque photo garde son format (deux colonnes sur mobile, trois sur
  ordinateur), au lieu de cases toutes identiques qui recadreraient les coiffures.
- **Agrandissement** au clic : famille, numÃ©ro, description ; Â« PrÃ©cÃ©dente Â» / Â« Suivante Â», flÃ¨ches
  du clavier, Ã‰chap pour fermer, retour sur la photo d'origine. Hauteur limitÃ©e, car les images
  viennent de vidÃ©os et deviennent floues si on les agrandit trop.
- **Filtre dans l'adresse** : `/galerie#onglerie` ouvre la page dÃ©jÃ  filtrÃ©e ; une famille sans photo
  (Perruques pour l'instant) affiche Â« Photos Ã  venir Â» et renvoie vers ses prestations.
- **Appel final** : Â« Une coiffure vous plaÃ®t ? Â», bouton WhatsApp.
- Pastilles et filtre par ancre sont dÃ©sormais **partagÃ©s** avec la page Prestations
  (`_components/filter-chips.tsx`, `lib/use-hash-filter.ts`).

**Photos** : les sept rÃ©alisations tirÃ©es des vidÃ©os, dont une nouvelle (vanilles, de dos). Elles sont
listÃ©es dans `src/content/gallery.ts`. Les photos de l'intÃ©rieur du salon n'y figurent pas : elles
iront sur la page Â« Le salon Â». L'ajout de photos depuis l'espace de gestion demandera un stockage de
fichiers ; il est prÃ©vu plus tard.

## 17. Page Le salon (13 dÃ©cembre 2026)

**Planche 04** : titre Â« Le salon Â» et sa phrase, photo du lieu, Â« Notre univers Â» avec ses trois
valeurs (Confort, HygiÃ¨ne, Professionnalisme), Â« Notre Ã©quipe Â». Textes repris de la planche.

- **Trois photos au lieu d'une grande** : la planche montre une photo panoramique ; nos images de
  l'intÃ©rieur viennent des vidÃ©os (portrait, basse dÃ©finition) et seraient floues agrandies. Elles
  sont donc prÃ©sentÃ©es cÃ´te Ã  cÃ´te, Ã  leur taille rÃ©elle, avec leur lÃ©gende (onglerie, pÃ©dicure, coin
  dÃ©tente). Sur mobile : la premiÃ¨re en largeur, les deux autres dessous.
- **Notre Ã©quipe** : emplacement Â« Photo Ã  venir Â» tant qu'il n'y a pas de photo de l'Ã©quipe (avec
  son accord). Aucun prÃ©nom ni chiffre.
- **Ajout** : Â« Venez nous rendre visite Â» avec l'adresse saisie dans les paramÃ¨tres, le bouton de
  rÃ©servation et Â« ItinÃ©raire Â» si un lien Google Maps est renseignÃ©.
- Mobile : Â« Profession-nalisme Â» se coupe proprement dans sa petite carte.

## 18. Contact et demande de rendez-vous (13 dÃ©cembre 2026)

**Page Contact (planche 04)** : Â« Contactez-nous Â» et sa phrase, liste WhatsApp (rÃ©ponse rapide),
TÃ©lÃ©phone (nous appeler), Adresse et Horaires, chacune n'apparaissant que si l'information est
saisie dans les ParamÃ¨tres. Ã€ cÃ´tÃ©, une carte Â« Ouvrir le plan Â» qui ouvre Google Maps (lien saisi, ou
recherche de l'adresse) : pas de carte intÃ©grÃ©e, qui chargerait un service tiers Ã  chaque visite.

**Prendre rendez-vous** (le bouton de la planche devient un formulaire sur la mÃªme page) :
prÃ©nom, nom facultatif, tÃ©lÃ©phone, prestation (familles et prestations saisies, ou Â« je ne sais pas
encore Â»), date souhaitÃ©e, moment de la journÃ©e, message.

- **Aucune disponibilitÃ© affichÃ©e, aucun crÃ©neau promis.** La demande est enregistrÃ©e au statut
  Â« demandÃ© Â», sans heure ; l'Ã©cran de confirmation le dit : Â« Ce n'est pas encore un rendez-vous
  confirmÃ© Â». Une rÃ©fÃ©rence est donnÃ©e (RDV-2026-00001), puis le bouton Â« Envoyer sur WhatsApp Â»
  ouvre la conversation avec le salon, rÃ©capitulatif prÃ©rempli. Sans numÃ©ro WhatsApp saisi, pas de
  bouton.
- **Fiche cliente sans doublon** : retrouvÃ©e par son numÃ©ro (normalisÃ© +225â€¦), crÃ©Ã©e sinon ; un
  formulaire public ne modifie jamais une fiche existante, et la rÃ©ponse est la mÃªme dans les deux
  cas (rien ne rÃ©vÃ¨le qu'un numÃ©ro est connu).
- **Protections** : jeton CSRF, champ piÃ¨ge anti-robots, 5 envois par quart d'heure et par adresse
  IP (`PUBLIC_FORM_RATE_LIMIT`), date entre aujourd'hui (fuseau du salon) et six mois.
- **Traces** : journal d'audit (action publique, sans auteur), notification pour la rÃ©ception, lien
  WhatsApp conservÃ©.

**Espaces de gestion** : rubrique Â« Demandes Â» (rÃ©ception et direction) : qui a demandÃ© quoi,
quand, avec appel ou rÃ©ponse WhatsApp en un geste. La confirmation d'un crÃ©neau se fera dans le
planning de l'espace rÃ©ception.

**ModÃ¨le de donnÃ©es** : colonne `appointments.requestedLabel` pour une demande portant sur une
famille sans prestation prÃ©cise (le catalogue peut Ãªtre vide).
