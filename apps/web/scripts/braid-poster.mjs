// Dessine l'image fixe de la « tresse d'or » (SVG), affichée avant la scène 3D, et à sa
// place sur les appareils modestes ou avec « moins d'animations ».
//
// Mêmes formules que src/app/(site)/_home/braid-geometry.ts ; projection orthographique
// avec la même inclinaison que la scène au repos. Les segments sont triés par profondeur
// pour que les brins passent bien les uns devant les autres.
//
// Usage : node scripts/braid-poster.mjs  (écrit public/images/hero/tresse-or-v.svg et -h.svg)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STRANDS = 3;
const TURNS = 2.6;
const LENGTH = 3.6;
const AMP_X = 0.44;
const AMP_Z = 0.26;
const R = 0.095;
const U_START = 0.05;
const U_END = 0.95;
const SEGMENTS = 150;

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const axisX = (u) => 0.18 * Math.sin(u * Math.PI * 1.2 - 0.6);
const axisY = (u) => (0.5 - u) * LENGTH;
function braidPoint(k, u) {
  const env = 0.2 + 0.8 * Math.min(smoothstep(U_START, 0.2, u), smoothstep(U_END, 0.8, u));
  const phase = u * TURNS * Math.PI * 2 + (k * Math.PI * 2) / STRANDS;
  return [axisX(u) + AMP_X * env * Math.sin(phase), axisY(u), AMP_Z * env * Math.sin(2 * phase)];
}

// Même pose que la scène au repos : légère inclinaison.
const TILT = -0.12;
const rotate = ([x, y, z]) => [
  x * Math.cos(TILT) - y * Math.sin(TILT),
  x * Math.sin(TILT) + y * Math.cos(TILT),
  z,
];

const SCALE = 100; // unités → px
const W = 260;
const H = 420;
const toPx = ([x, y]) => [W / 2 + x * SCALE, H / 2 - y * SCALE];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const DEEP = [92, 60, 26];
const SHADOW = [122, 84, 40];
const BODY = [196, 154, 92];
const LIGHT = [246, 226, 184];

const items = [];
// Chaque brin est découpé en tronçons de CHUNK segments, dessinés d'un seul trait : les bords
// restent lisses, et le tri par profondeur des tronçons suffit aux croisements.
const CHUNK = 6;
const w = R * 2 * SCALE;
for (let k = 0; k < STRANDS; k++) {
  for (let start = 0; start < SEGMENTS; start += CHUNK) {
    const pts = [];
    for (let i = start; i <= Math.min(SEGMENTS, start + CHUNK + 1); i++) {
      pts.push(rotate(braidPoint(k, U_START + ((U_END - U_START) * i) / SEGMENTS)));
    }
    const z = pts.reduce((s, p) => s + p[2], 0) / pts.length;
    const depth = (z + AMP_Z) / (2 * AMP_Z); // 0 derrière, 1 devant
    const px = pts.map(toPx);
    const line = (ox, oy, color, width) =>
      `<polyline points="${px.map(([x, y]) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`).join(' ')}" stroke="${hex(color)}" stroke-width="${width.toFixed(1)}"/>`;
    items.push({
      z,
      svg:
        // Bord ombré en bas à droite, puis le corps du brin : le volume se lit comme en 3D.
        line(w * 0.1, w * 0.08, mix(DEEP, SHADOW, 0.4 * depth), w) +
        line(0, 0, mix(SHADOW, BODY, 0.3 + 0.7 * depth), w * 0.9) +
        line(-w * 0.1, -w * 0.07, mix(BODY, LIGHT, 0.1 + 0.45 * depth), w * 0.5) +
        line(-w * 0.2, -w * 0.13, mix(BODY, LIGHT, 0.45 + 0.5 * depth), w * 0.1),
    });
  }
}
items.sort((a, b) => a.z - b.z);

function cuff(u) {
  const [cx, cy] = toPx(rotate([axisX(u), axisY(u), 0]));
  const angle = (-TILT * 180) / Math.PI;
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle.toFixed(1)})"><rect x="-19" y="-9" width="38" height="18" rx="5" fill="url(#cuff)"/><rect x="-19" y="-9" width="38" height="18" rx="5" fill="none" stroke="#8a5f2a" stroke-opacity="0.35"/></g>`;
}

const body = `<defs><linearGradient id="cuff" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6c33"/><stop offset="0.38" stop-color="#f1dcae"/><stop offset="0.62" stop-color="#d1a965"/><stop offset="1" stop-color="#8a5f2a"/></linearGradient></defs><g stroke-linecap="round" stroke-linejoin="round">${items.map((i) => i.svg).join('')}</g>${cuff(U_START)}${cuff(U_END)}`;

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/images/hero');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(
  path.join(out, 'tresse-or-v.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none">${body}</svg>\n`,
);
fs.writeFileSync(
  path.join(out, 'tresse-or-h.svg'),
  // Version couchée (mobile), recadrée sur une bande de 170 px de haut.
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${(W - 170) / 2} ${H} 170" fill="none"><g transform="translate(${H} 0) rotate(90)">${body}</g></svg>\n`,
);
console.log('tresse-or-v.svg et tresse-or-h.svg écrits dans', out);
