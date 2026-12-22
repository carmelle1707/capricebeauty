import type { StaticImageData } from 'next/image';
import heroArtOfHair from '../../public/images/hero/art-of-hair-sujet.png';
import heroKnotless from '../../public/images/hero/knotless-miel.jpg';
import heroNaturel from '../../public/images/hero/naturel-profil.jpg';
import heroTresses from '../../public/images/hero/tresses-profil.jpg';
import servicesEnfants from '../../public/images/services/enfants.jpg';
import servicesOnglerie from '../../public/images/services/onglerie.jpg';
import servicesPerruques from '../../public/images/services/perruques.jpg';
import servicesTresses from '../../public/images/services/tresses.jpg';
import hsEnfant from '../../public/images/hairstyles/enfant-nattes.jpg';
import hsManucure from '../../public/images/hairstyles/manucure-salon.jpg';
import hsPerruque from '../../public/images/hairstyles/perruque-ondulee.jpg';
import hsTressage from '../../public/images/hairstyles/tressage-mains.jpg';
import hsTresses from '../../public/images/hairstyles/tresses-collees.jpg';
import gBoxBraids from '../../public/images/gallery/box-braids-sourire.jpg';
import gChignon from '../../public/images/gallery/chignon-tresse.jpg';
import gCornrows from '../../public/images/gallery/cornrows-profil.jpg';
import gEnfantMains from '../../public/images/gallery/enfant-nattes-mains.jpg';
import gEnfantDos from '../../public/images/gallery/enfant-tresses-dos.jpg';
import gMicro from '../../public/images/gallery/micro-tresses-dos.jpg';
import gOnglesFrench from '../../public/images/gallery/ongles-french-fleur.jpg';
import gOnglesNude from '../../public/images/gallery/ongles-nude.jpg';
import gOnglesPastel from '../../public/images/gallery/ongles-pastel.jpg';
import gOnglesRoses from '../../public/images/gallery/ongles-roses.jpg';
import gPerruqueBuste from '../../public/images/gallery/perruque-buste.jpg';
import gPerruqueLisse from '../../public/images/gallery/perruque-lisse.jpg';
import gPosePerruque from '../../public/images/gallery/pose-perruque.jpg';
import gRaies from '../../public/images/gallery/raies-carrees.jpg';
import gTressageEnfant from '../../public/images/gallery/tressage-enfant.jpg';
import gTressesMain from '../../public/images/gallery/tresses-main.jpg';
import gPerles from '../../public/images/gallery/tresses-perles-dos.jpg';
import productsAccessoires from '../../public/images/products/accessoires.jpg';
import productsFleursOr from '../../public/images/products/fleurs-or.jpg';
import hsNaturel from '../../public/images/hairstyles/naturel-sourire.jpg';

/**
 * Registre des visuels d'illustration du site (démonstration commerciale).
 *
 * Toutes ces photos viennent de banques d'images libres : Unsplash (licence Unsplash) et
 * Pexels (licence Pexels). Usage commercial autorisé, sans attribution obligatoire ; les
 * auteurs sont tout de même consignés ici. Images téléchargées et redimensionnées dans
 * `public/images/` : le site ne dépend d'aucun lien externe.
 *
 * Règles :
 * - aucune de ces personnes n'est une cliente ou une employée de Caprice Beauty ; chaque
 *   photo porte la mention discrète « Visuel d'illustration » (`illustration: true`) ;
 * - aucune photo de produit n'est présentée comme un produit vendu par le salon ;
 * - enfants : uniquement des vues de dos ou de détail de coiffure, sans visage.
 *
 * Pour remplacer un visuel par une vraie photo du salon : déposer le fichier dans le même
 * dossier, changer l'import ci-dessus et passer `illustration` à `false`.
 */
export interface SiteImage {
  src: StaticImageData;
  alt: string;
  illustration: boolean;
  credit: { author: string | null; bank: 'Unsplash' | 'Pexels'; url: string };
}

const unsplash = (photo: string, author: string): SiteImage['credit'] => ({
  author,
  bank: 'Unsplash',
  url: `https://images.unsplash.com/photo-${photo}`,
});
const pexels = (id: string): SiteImage['credit'] => ({
  author: null,
  bank: 'Pexels',
  url: `https://www.pexels.com/photo/${id}/`,
});

const img = (src: StaticImageData, alt: string, credit: SiteImage['credit']): SiteImage => ({
  src,
  alt,
  illustration: true,
  credit,
});

export const IMAGES = {
  // Hero « The Art of Hair » : sujet détouré (scripts/hero-cutout.mjs), fond transparent.
  heroArtOfHair: img(
    heroArtOfHair,
    'Femme aux longues knotless braids auburn, tresses en mouvement',
    unsplash('1709672262851-367d7eba09c6', 'Good Faces'),
  ),

  // Anciennes vues du Hero (diaporama retiré le 22 décembre 2026), gardées pour d'autres usages.
  heroTresses: img(
    heroTresses,
    'Femme de profil, longue tresse plaquée sur fond ocre',
    unsplash('1527203561188-dae1bc1a417f', 'Jessica Felicio'),
  ),
  heroKnotless: img(
    heroKnotless,
    'Femme aux knotless braids couleur miel, regard par-dessus l’épaule',
    unsplash('1658497730270-b5f4fef00ae1', 'Jabari Timothy'),
  ),
  heroNaturel: img(
    heroNaturel,
    'Femme aux cheveux naturels bouclés, de profil, lumière chaude',
    unsplash('1577746838851-816a43ca8733', 'Huha Inc.'),
  ),

  // Expertises de l'accueil
  servicesTresses: img(
    servicesTresses,
    'Femme souriante aux longues box braids',
    unsplash('1572954889228-2b12a55144d1', 'Gustavo Spindula'),
  ),
  servicesPerruques: img(
    servicesPerruques,
    'Femme de profil, perruque lisse au carré long',
    pexels('7447392'),
  ),
  servicesOnglerie: img(
    servicesOnglerie,
    'Ongles en amande dorés',
    unsplash('1770210257340-dc2b0f44642a', 'Caroline Badran'),
  ),
  servicesEnfants: img(
    servicesEnfants,
    'Coiffure d’enfant vue de dessus : nattes collées en étoile',
    pexels('4671331'),
  ),

  // Familles de la page Prestations
  hsTresses: img(
    hsTresses,
    'Femme aux nattes collées, chemise blanche',
    unsplash('1592520113018-180c8bc831c9', 'Etty Fidele'),
  ),
  hsPerruque: img(
    hsPerruque,
    'Femme aux longs cheveux ondulés, portrait studio',
    unsplash('1645736279976-59f8fd22720c', 'Dellon Thomas'),
  ),
  hsManucure: img(
    hsManucure,
    'Manucure en cours : préparation des ongles',
    unsplash('1632345031435-8727f6897d53', 'Giorgio Trovato'),
  ),
  hsEnfant: img(hsEnfant, 'Coiffure d’enfant vue de dessus : nattes collées', pexels('33664383')),
  hsTressage: img(
    hsTressage,
    'Mains qui tressent des cheveux, gros plan',
    unsplash('1757866332394-a2581b937482', 'Mohamed B.'),
  ),

  // Galerie
  gBoxBraids: img(
    gBoxBraids,
    'Box braids longues relevées en demi-queue',
    unsplash('1572955304332-bf714bd49add', 'Gustavo Spindula'),
  ),
  gPerles: img(
    gPerles,
    'Tresses ornées de perles, vues de dos',
    unsplash('1648010035195-6b0a56e14667', 'Anthony McKissic'),
  ),
  gMicro: img(
    gMicro,
    'Micro-tresses très longues, vues de dos',
    unsplash('1663851071150-b6617bbee927', 'J Morgan'),
  ),
  gCornrows: img(
    gCornrows,
    'Nattes collées de profil, portrait noir et blanc',
    unsplash('1673470907547-1c0c6a996095', 'Ben Iwara'),
  ),
  gTressesMain: img(
    gTressesMain,
    'Main posée dans de longues tresses, gros plan',
    unsplash('1636302925868-52075f44d810', 'Michael Starkie'),
  ),
  gChignon: img(
    gChignon,
    'Tresses relevées en chignon haut',
    unsplash('1533674639815-52f8aea1b132', 'Suad Kamardeen'),
  ),
  gRaies: img(
    gRaies,
    'Box braids en cours : raies carrées nettes',
    unsplash('1757866332825-42368c1105e8', 'Mohamed B.'),
  ),
  gPerruqueLisse: img(
    gPerruqueLisse,
    'Perruque longue et lisse, raie au milieu',
    pexels('12510834'),
  ),
  gPosePerruque: img(gPosePerruque, 'Pose d’un bonnet avant la perruque', pexels('6923373')),
  gPerruqueBuste: img(
    gPerruqueBuste,
    'Perruque longue sur tête de présentation',
    unsplash('1663582815337-52558dc2f9fd', 'J Morgan'),
  ),
  gOnglesNude: img(
    gOnglesNude,
    'Ongles nude en amande',
    unsplash('1610992015762-45dca7fa3a85', 'Chelson Tamares'),
  ),
  gOnglesFrench: img(
    gOnglesFrench,
    'French manucure, main tenant une fleur',
    unsplash('1762373349045-c2decd4ec3f3', 'Anna Meshkov'),
  ),
  gOnglesRoses: img(
    gOnglesRoses,
    'Ongles rose poudré',
    unsplash('1612887390768-fb02affea7a6', 'Jodene Isakowitz'),
  ),
  gOnglesPastel: img(
    gOnglesPastel,
    'Ongles longs aux pointes pastel',
    unsplash('1758178309407-6562d1687b01', 'Shalom Ejiofor'),
  ),
  gEnfantDos: img(gEnfantDos, 'Nattes collées d’enfant, vues de dos', pexels('10825829')),
  gEnfantMains: img(
    gEnfantMains,
    'Nattes d’enfant, visage caché dans les mains',
    pexels('12788372'),
  ),
  gTressageEnfant: img(gTressageEnfant, 'Tressage d’une natte, gros plan', pexels('11482128')),

  // Produits (ambiance uniquement : ce ne sont pas des produits du salon)
  productsAccessoires: img(
    productsAccessoires,
    'Peigne en bois, chouchous et pinces à cheveux sur un linge clair',
    unsplash('1774301844178-c9ce96b76d92', 'Svitlanka Dlinnaya'),
  ),
  /** Accueil, aperçu de la boutique. */
  productsFleursOr: img(
    productsFleursOr,
    'Trois pinces à cheveux dorées en forme de fleur sur un fond clair',
    unsplash('1758723208952-e5b534af5515', 'Ruan Richard Rodrigues'),
  ),

  // Page Contact
  hsNaturel: img(
    hsNaturel,
    'Femme souriante aux cheveux naturels coiffés en afro',
    unsplash('1699220274995-a37956b7e43e', 'JEaLiFe Pictures'),
  ),
} satisfies Record<string, SiteImage>;
