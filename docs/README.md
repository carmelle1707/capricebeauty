# Caprice Beauty Management — Dossier de conception

Plateforme de gestion du salon Caprice Beauty : site public, espace réception, tableau de bord de la patronne,
WhatsApp, réservations, prestations, produits, commandes et paiements.

| # | Document | Contenu |
|---|---|---|
| 01 | [Audit de l'environnement](01-audit-environnement.md) | machine, WSL, outils, ports |
| 02 | [Architecture technique](02-architecture.md) | monorepo, modules, sécurité, front, **feuille de route par phases** |
| 03 | [Modèle de données](03-modele-donnees.md) + [schema.prisma](../apps/api/prisma/schema.prisma) | 37 modèles, règles financières, contraintes SQL |
| 04 | [Rôles et permissions](04-permissions.md) | matrice OWNER, RECEPTIONIST, SUPER_ADMIN |
| 05 | [Endpoints API](05-api.md) | routes REST par module |
| 06 | [Plan de tests](06-plan-de-tests.md) | unitaires, intégration, bout en bout, sécurité, performance |
| 07 | [Dépendances et risques](07-dependances-risques.md) | versions vérifiées, 14 risques et leurs parades |
| 08 | [Direction artistique](08-direction-artistique.md) + [maquettes](maquettes/) | choix entre variantes, palette relevée, plan de la phase 2 |
| 09 | [Mise en ligne gratuite](09-mise-en-ligne.md) | Netlify + Render + Neon, pas à pas, limites du gratuit, sauvegardes |

## Questions ouvertes (à trancher par le salon)

Aucune de ces informations n'est inventée dans le code : elles seront saisies dans les paramètres.
Certaines changent toutefois les règles métier et doivent être connues avant la phase concernée.

| Sujet | Question | Phase |
|---|---|---|
| Hébergement | Où héberger le site, l'API, la base et les images ? Budget mensuel ? Nom de domaine ? | 7 (à anticiper) |
| Moyens de paiement | Lesquels sont acceptés (espèces, Orange Money, MTN, Moov, Wave, carte) ? | 4 |
| Acomptes | Exigés pour quelles prestations ? Remboursables en cas d'annulation, et sous quel délai ? | 3–4 |
| Remises | Plafond autorisé à la réceptionniste ? | 4 |
| Remboursements | Réservés à la patronne, ou délégables sous un plafond ? | 4 |
| Monnaie rendue | Un paiement supérieur au reste dû est-il refusé, ou la différence est-elle rendue (espèces) ? | 4 |
| Livraison | Les produits sont-ils livrés ou uniquement retirés au salon ? Frais ? | 5 |
| Fiscalité | Le salon facture-t-il la TVA ? Faut-il des factures numérotées en plus des tickets ? | 4 |
| Personnel | Combien d'employées ? Le planning se fait-il par employée, ou aussi par poste ou fauteuil ? | 3 |
| Comptes | Combien de réceptionnistes ? La patronne veut-elle la double authentification ? | 1 |
| Contenus | Tarifs, horaires, adresse, numéros, réseaux sociaux, photos réelles (vidéos annoncées) | 2 |
| Chiffres | « 1000+ clientes », taille de l'équipe (page Le salon) : chiffres réels ? | 2 |
| Logo | Le salon a-t-il un logo officiel (fichier vectoriel) ? | 2 |
| Données personnelles | Déclaration ARTCI faite ou à faire ? | 7 |
