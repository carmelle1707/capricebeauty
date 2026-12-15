import type { StaticImageData } from 'next/image';
import enfantPerles from '@/assets/medias/enfant-perles.jpg';
import equipeTabliers from '@/assets/medias/equipe-tabliers.jpg';
import onglesAmande from '@/assets/medias/ongles-amande.jpg';
import onglesFrench from '@/assets/medias/ongles-french.jpg';
import salonCoin from '@/assets/medias/salon-coin.jpg';
import salonOnglerie from '@/assets/medias/salon-onglerie.jpg';
import salonPedicure from '@/assets/medias/salon-pedicure.jpg';
import tressesEtoile from '@/assets/medias/tresses-afro.png';
import tressesChignon from '@/assets/medias/tresses-chignon.jpg';
import tressesLongues from '@/assets/medias/tresses-longues.jpg';
import vanillesDos from '@/assets/medias/vanilles-dos.jpg';

/**
 * Photos du site, toutes extraites des vidéos du salon (enregistrements d'écran TikTok,
 * 384 × 848 px). Elles sont recadrées sans l'interface et restent en basse définition :
 * à remplacer par de vraies photos dès que possible, en gardant les mêmes clés.
 *
 * Les clientes visibles doivent avoir donné leur accord avant la mise en ligne (pour les
 * enfants : l'accord d'un parent). Seuls des plans de dos, sans visage, sont retenus.
 */
export interface Media {
  src: StaticImageData;
  alt: string;
  /** Photo de banque d'images (voir `images.ts`) : affichée avec « Visuel d'illustration ». */
  illustration?: boolean;
}

export const MEDIAS = {
  salonOnglerie: {
    src: salonOnglerie,
    alt: 'Espace onglerie du salon : tables de manucure, fauteuils en rotin et suspensions tressées',
  },
  salonPedicure: {
    src: salonPedicure,
    alt: 'Espace pédicure : deux fauteuils blancs devant une arche lumineuse',
  },
  salonCoin: {
    src: salonCoin,
    alt: 'Coin d’attente du salon : canapé terracotta, coussins et tableaux',
  },
  equipeTabliers: {
    src: equipeTabliers,
    alt: 'Deux membres de l’équipe, de dos, nouent leur tablier rose avant d’accueillir les clientes',
  },
  tressesLongues: {
    src: tressesLongues,
    alt: 'Longues tresses collées en motifs, vues de dos',
  },
  tressesChignon: {
    src: tressesChignon,
    alt: 'Nattes collées réunies en chignon bouclé, vues de dos',
  },
  tressesEtoile: {
    src: tressesEtoile,
    alt: 'Nattes collées en étoile terminées par une queue de cheval bouclée, vues de dos',
  },
  vanillesDos: {
    src: vanillesDos,
    alt: 'Vanilles (twists) serrées, vues de dos et de profil',
  },
  enfantPerles: {
    src: enfantPerles,
    alt: 'Coiffure d’enfant : nattes collées remontées en chignon bouclé, perles colorées, vue de dos',
  },
  onglesAmande: {
    src: onglesAmande,
    alt: 'Ongles longs en amande, french bleu ciel et décor nacré',
  },
  onglesFrench: {
    src: onglesFrench,
    alt: 'Ongles en amande, french blanche décorée',
  },
} satisfies Record<string, Media>;
