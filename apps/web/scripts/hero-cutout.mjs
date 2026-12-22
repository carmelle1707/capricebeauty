// Détourage du sujet du Hero « The Art of Hair ».
//
// Source : Unsplash, photo Tp6WUy93oqQ de Good Faces (licence Unsplash), fond de studio clair.
//   curl -L -o /tmp/hero-source.jpg "https://images.unsplash.com/photo-1709672262851-367d7eba09c6?w=2400&q=90&fm=jpg"
//   node scripts/hero-cutout.mjs /tmp/hero-source.jpg
// Écrit public/images/hero/art-of-hair-sujet.png (sujet sur fond transparent, coupé à la taille).
//
// Méthode, sans service extérieur : le fond est modélisé (profil vertical pris sur le bord
// droit, profil horizontal pris au-dessus de la tête), l'opacité vient de l'écart à ce fond,
// puis la couleur du fond est retirée des bords semi-transparents (pas de halo). Les mèches
// coupées par le bord gauche de la photo s'effacent progressivement.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '..', 'package.json'));
const sharp = require(
  require.resolve('sharp', { paths: [path.dirname(require.resolve('next/package.json'))] }),
);

const [, , source] = process.argv;
if (!source) throw new Error('Usage : node scripts/hero-cutout.mjs <photo-source.jpg>');
const OUT = path.join(here, '..', 'public', 'images', 'hero', 'art-of-hair-sujet.png');

const { data: px, info } = await sharp(source)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const at = (x, y) => (y * W + x) * 3;

// Profil vertical du fond : moyenne des 4 % de colonnes de droite, lissée.
const right = [];
for (let y = 0; y < H; y++) {
  const s = [0, 0, 0];
  let n = 0;
  for (let x = Math.floor(W * 0.96); x < W; x++, n++)
    for (let c = 0; c < 3; c++) s[c] += px[at(x, y) + c];
  right.push(s.map((v) => v / n));
}
const smooth = (arr, r) =>
  arr.map((_, i) => {
    const s = [0, 0, 0];
    let n = 0;
    for (let d = -r; d <= r; d++, n++) {
      const v = arr[Math.min(arr.length - 1, Math.max(0, i + d))];
      for (let c = 0; c < 3; c++) s[c] += v[c];
    }
    return s.map((v) => v / n);
  });
const rowBg = smooth(right, 40);

// Profil horizontal : bande au-dessus de la tête (8 % du haut), rapporté au bord droit.
const top = [];
const yTop = Math.floor(H * 0.08);
for (let x = 0; x < W; x++) {
  const s = [0, 0, 0];
  for (let y = 0; y < yTop; y++) for (let c = 0; c < 3; c++) s[c] += px[at(x, y) + c];
  top.push(s.map((v) => v / yTop));
}
const colBg = smooth(top, 30);
const ref = colBg[W - 1];

const LO = 16;
const HI = 52;
const out = Buffer.alloc(W * H * 4);
const fade = Math.round(W * 0.12);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const k = at(x, y);
    const bg = [0, 1, 2].map((c) => (rowBg[y][c] * colBg[x][c]) / Math.max(1, ref[c]));
    const d = Math.hypot(px[k] - bg[0], px[k + 1] - bg[1], px[k + 2] - bg[2]);
    let a = d <= LO ? 0 : d >= HI ? 1 : (d - LO) / (HI - LO);
    // Ombre portée sur le fond : grise (peu saturée) et peu foncée. Le sujet, lui, est saturé
    // (peau, tresses, jean) ou franchement sombre.
    const chroma = Math.max(px[k], px[k + 1], px[k + 2]) - Math.min(px[k], px[k + 1], px[k + 2]);
    if (d < 90 && chroma < 26)
      a *= Math.max(0, (chroma - 10) / 16) ** 1.5 + Math.max(0, (d - 60) / 30);
    a = Math.min(1, a);
    const o = (y * W + x) * 4;
    for (let c = 0; c < 3; c++) {
      // Couleur débarrassée du fond : C = (P − (1 − a)·B) / a (avant l'effacement du bord).
      const v = a > 0.08 ? (px[k + c] - (1 - a) * bg[c]) / a : px[k + c];
      out[o + c] = Math.max(0, Math.min(255, Math.round(v)));
    }
    out[o + 3] = Math.round(a * (x < fade ? (x / fade) ** 1.5 : 1) * 255);
  }
}

// Cadrage : du haut de la tête à la taille. Étalonnage chaud : un peu moins de bleu (veste en
// jean) pour rester dans la palette ivoire, champagne et brun.
const crop = { left: 0, top: Math.round(H * 0.07), width: W, height: Math.round(H * 0.6) };
await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .extract(crop)
  .recomb([
    [1.04, 0.04, 0],
    [0.02, 1.0, 0],
    [0, 0.03, 0.86],
  ])
  .resize({ width: 1600 })
  .png({ compressionLevel: 9, palette: false })
  .toFile(OUT);
console.log(OUT);
