'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';

/**
 * Ruban doré du Hero, en WebGL. Il reprend exactement le tracé de l'arc SVG (même repère
 * 420 × 260) pour que le passage de l'un à l'autre soit invisible, puis ondule lentement :
 * le ruban se vrille, ce qui fait jouer la lumière sur sa face, et se déplace de quelques
 * pixels seulement. Le pointeur ne fait qu'accentuer légèrement la vrille.
 *
 * Chargé à la demande par `hero-ribbon.tsx`, jamais rendu côté serveur.
 */

const VIEW_W = 420;
const VIEW_H = 260;
const SEGMENTS = 140;

/** Passe d'un point du repère SVG (y vers le bas) au repère 3D centré (y vers le haut). */
function svgPoint(x: number, y: number) {
  return new THREE.Vector3(x - VIEW_W / 2, VIEW_H / 2 - y, 0);
}

/** Dégradé de l'arc SVG (`#hero-gold`). */
const GOLD_STOPS: [number, string][] = [
  [0, '#8a5f2a'],
  [0.45, '#d9b77d'],
  [0.7, '#b48e57'],
  [1, '#e8d2a6'],
];

function goldAt(u: number, out: THREE.Color) {
  for (let i = 1; i < GOLD_STOPS.length; i++) {
    const [p1, c1] = GOLD_STOPS[i]!;
    if (u <= p1) {
      const [p0, c0] = GOLD_STOPS[i - 1]!;
      return out.set(c0).lerp(new THREE.Color(c1), (u - p0) / (p1 - p0));
    }
  }
  return out.set(GOLD_STOPS[GOLD_STOPS.length - 1]![1]);
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

interface RibbonSpec {
  curve: THREE.CubicBezierCurve3;
  /** Demi-largeur en unités du repère SVG. */
  halfWidth: number;
  /** Déplacement maximal dans le plan, en unités du repère. */
  drift: number;
  /** Vrille maximale, en radians. */
  twist: number;
  phase: number;
  gradient: boolean;
}

const MAIN: RibbonSpec = {
  // Arc épais : « M-10 262 C40 150 150 96 300 92 »
  curve: new THREE.CubicBezierCurve3(
    svgPoint(-10, 262),
    svgPoint(40, 150),
    svgPoint(150, 96),
    svgPoint(300, 92),
  ),
  halfWidth: 10,
  drift: 2.4,
  twist: 0.75,
  phase: 0,
  gradient: true,
};

const FILAMENT: RibbonSpec = {
  // Filet fin : « M-10 214 C60 120 190 72 420 78 »
  curve: new THREE.CubicBezierCurve3(
    svgPoint(-10, 214),
    svgPoint(60, 120),
    svgPoint(190, 72),
    svgPoint(420, 78),
  ),
  halfWidth: 1.3,
  drift: 3.2,
  twist: 0.5,
  phase: 1.7,
  gradient: false,
};

/** Pointeur horizontal normalisé (-1 à 1), lu sur toute la fenêtre. */
function usePointerX() {
  const target = useRef(0);
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      target.current = (e.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  return target;
}

interface RibbonData {
  spec: RibbonSpec;
  geometry: THREE.BufferGeometry;
  /** Points du tracé d'origine et normales dans le plan, calculés une fois. */
  base: THREE.Vector3[];
  normals: THREE.Vector3[];
  center: THREE.Vector3;
  across: THREE.Vector3;
  /** Pointeur lissé, pour que le ruban suive sans à-coups. */
  lean: number;
}

function buildRibbon(spec: RibbonSpec): RibbonData {
  const count = SEGMENTS + 1;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 2 * 3);
  const colors = new Float32Array(count * 2 * 3);
  const index: number[] = [];
  const color = new THREE.Color();
  const base: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];

  for (let i = 0; i < count; i++) {
    const u = i / SEGMENTS;
    base.push(spec.curve.getPointAt(u));
    const t = spec.curve.getTangentAt(u);
    normals.push(new THREE.Vector3(-t.y, t.x, 0).normalize());
    goldAt(u, color);
    color.toArray(colors, i * 6);
    color.toArray(colors, i * 6 + 3);
    if (i < SEGMENTS) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (spec.gradient) geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(index);

  const data: RibbonData = {
    spec,
    geometry,
    base,
    normals,
    center: new THREE.Vector3(),
    across: new THREE.Vector3(),
    lean: 0,
  };
  animateRibbon(data, 0, 0);
  return data;
}

/** Recalcule les sommets du ruban pour l'instant `time` (secondes). */
function animateRibbon(data: RibbonData, time: number, pointerX: number) {
  const { spec, geometry, base, normals, center, across } = data;
  data.lean += (pointerX - data.lean) * 0.04;
  const lean = data.lean * 0.35;
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;

  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS;
    const envelope = Math.sin(Math.PI * Math.min(1, u * 1.15));
    const wave = Math.sin(u * 5.5 - time * 0.8 + spec.phase);
    const theta =
      (spec.twist * Math.sin(u * 3.8 - time * 0.6 + spec.phase) + lean) * (0.35 + 0.65 * u);
    const hw = spec.halfWidth * (1 - 0.8 * smoothstep(0.84, 1, u));

    const n = normals[i]!;
    center
      .copy(base[i]!)
      .addScaledVector(n, wave * spec.drift * envelope)
      .setZ(Math.cos(u * 4 - time * 0.5) * 6 * envelope);
    // Direction de la largeur : dans le plan quand theta = 0, vers la caméra quand il augmente.
    across.set(n.x * Math.cos(theta), n.y * Math.cos(theta), Math.sin(theta));

    const k = i * 6;
    arr[k] = center.x + across.x * hw;
    arr[k + 1] = center.y + across.y * hw;
    arr[k + 2] = center.z + across.z * hw;
    arr[k + 3] = center.x - across.x * hw;
    arr[k + 4] = center.y - across.y * hw;
    arr[k + 5] = center.z - across.z * hw;
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function Ribbon({ spec, pointer }: { spec: RibbonSpec; pointer: RefObject<number> }) {
  const [ribbon] = useState(() => buildRibbon(spec));
  useEffect(() => () => ribbon.geometry.dispose(), [ribbon]);
  useFrame(({ clock }) => animateRibbon(ribbon, clock.elapsedTime, pointer.current ?? 0));

  const geometry = ribbon.geometry;
  return spec.gradient ? (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.45} metalness={0.4} side={THREE.DoubleSide} />
    </mesh>
  ) : (
    <mesh geometry={geometry}>
      <meshBasicMaterial color="#b48e57" transparent opacity={0.55} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Caméra orthographique cadrée sur le repère 420 × 260, quelle que soit la taille. */
function FitView() {
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  useLayoutEffect(() => fitCamera(camera, width), [camera, width]);
  return null;
}

function fitCamera(camera: THREE.Camera, width: number) {
  if (!(camera instanceof THREE.OrthographicCamera)) return;
  camera.zoom = width / VIEW_W;
  camera.updateProjectionMatrix();
}

/** Signale le premier rendu effectif, pour ne masquer l'arc SVG qu'à ce moment-là. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export default function RibbonScene({
  className,
  onReady,
  onFail,
}: {
  className: string;
  onReady: () => void;
  onFail: () => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const pointer = usePointerX();

  // Aucun calcul quand le Hero n'est plus à l'écran.
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapper} className={className}>
      <Canvas
        orthographic
        flat
        dpr={[1, 2]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [0, 0, 200], near: 1, far: 400 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', onFail, { once: true });
        }}
      >
        <FitView />
        <ambientLight intensity={1.5} color="#fff4e6" />
        <directionalLight position={[-120, 160, 220]} intensity={1.9} color="#fff1d9" />
        <directionalLight position={[220, -80, 120]} intensity={0.7} color="#ffd9a8" />
        <Ribbon spec={FILAMENT} pointer={pointer} />
        <Ribbon spec={MAIN} pointer={pointer} />
        <FirstFrame onReady={onReady} />
      </Canvas>
    </div>
  );
}
