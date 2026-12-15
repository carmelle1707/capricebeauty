/**
 * Géométrie de la « tresse d'or » du Hero : trois brins tressés (tresse à trois brins), qui
 * se resserrent à chaque extrémité dans une bague. Partagée par la scène 3D et par le script
 * qui dessine son image fixe (scripts/braid-poster.mjs reprend les mêmes formules).
 *
 * Repère : la tresse est verticale, centrée sur l'origine, longue de `LENGTH` unités.
 */

export const STRANDS = 3;
/** Nombre de croisements complets le long de la tresse. */
export const TURNS = 2.6;
export const LENGTH = 3.6;
export const AMP_X = 0.44;
export const AMP_Z = 0.26;
export const STRAND_RADIUS = 0.095;
/** Les brins vont de U_START à U_END ; les bagues cachent leurs extrémités. */
export const U_START = 0.05;
export const U_END = 0.95;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Légère courbe en S de l'axe de la tresse, pour un tracé plus sculptural que droit. */
export function axisX(u: number) {
  return 0.18 * Math.sin(u * Math.PI * 1.2 - 0.6);
}

export function axisY(u: number) {
  return (0.5 - u) * LENGTH;
}

/** Point du brin `k` (0, 1 ou 2) à l'abscisse `u` (0 en haut, 1 en bas). */
export function braidPoint(k: number, u: number): [number, number, number] {
  // Les brins se rejoignent près des bagues.
  const envelope = 0.2 + 0.8 * Math.min(smoothstep(U_START, 0.2, u), smoothstep(U_END, 0.8, u));
  const phase = u * TURNS * Math.PI * 2 + (k * Math.PI * 2) / STRANDS;
  return [
    axisX(u) + AMP_X * envelope * Math.sin(phase),
    axisY(u),
    AMP_Z * envelope * Math.sin(2 * phase),
  ];
}
