'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Anneau d'or autour du bouton de réservation : un anneau fin, très incliné, qui oscille
 * doucement et se penche vers le pointeur, avec une perle qui en fait le tour. Il reprend
 * l'ellipse de son image fixe (`cta-ring.tsx`) au repos.
 *
 * Chargé à la demande par `cta-ring.tsx`, jamais rendu côté serveur.
 */

/** Inclinaison de l'anneau au repos : ellipse de rapport cos(1,15) ≈ 0,41. */
export const RING_TILT = 1.15;
/** Largeur visible de la scène, en unités ; l'anneau mesure 2 unités. */
export const RING_VIEW_WIDTH = 2.4;
/** Focale longue : l'anneau très incliné garde une ellipse régulière et reste dans le cadre. */
const FOV = 10;

function Ring() {
  const group = useRef<THREE.Group>(null);
  const bead = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const ring = useMemo(() => new THREE.TorusGeometry(1, 0.026, 18, 180), []);
  const halo = useMemo(() => new THREE.TorusGeometry(1.07, 0.007, 8, 180), []);
  const pearl = useMemo(() => new THREE.SphereGeometry(0.055, 24, 16), []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      ring.dispose();
      halo.dispose();
      pearl.dispose();
    };
  }, [ring, halo, pearl]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = pointer.current;
    p.sx += (p.x - p.sx) * 0.05;
    p.sy += (p.y - p.sy) * 0.05;
    if (group.current) {
      group.current.rotation.x = RING_TILT + Math.sin(t * 0.5) * 0.06 + p.sy * 0.08;
      group.current.rotation.y = Math.sin(t * 0.37) * 0.1 + p.sx * 0.14;
    }
    if (bead.current) {
      const a = -t * 0.55 - Math.PI / 2;
      bead.current.position.set(Math.cos(a), Math.sin(a), 0);
    }
  });

  return (
    <group rotation={[0, 0, -0.1]}>
      <group ref={group} rotation={[RING_TILT, 0, 0]}>
        <mesh geometry={ring}>
          <meshPhysicalMaterial color="#d6b27c" metalness={1} roughness={0.26} clearcoat={0.4} />
        </mesh>
        <mesh geometry={halo} rotation={[0, 0, 0.6]}>
          <meshStandardMaterial color="#c9a46c" metalness={1} roughness={0.4} />
        </mesh>
        <mesh ref={bead} geometry={pearl}>
          <meshPhysicalMaterial color="#efd9ae" metalness={1} roughness={0.15} />
        </mesh>
      </group>
    </group>
  );
}

function Studio() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.85;
    return () => {
      scene.environment = null;
      env.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return null;
}

/** Recule la caméra pour montrer `RING_VIEW_WIDTH` unités de large. */
function Framing() {
  const get = useThree((s) => s.get);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const { camera } = get();
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const visibleHeight = (RING_VIEW_WIDTH * size.height) / size.width;
    camera.position.set(0, 0, visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.updateProjectionMatrix();
  }, [get, size]);
  return null;
}

function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export default function RingScene({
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
        dpr={[1, 1.5]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ fov: FOV, near: 0.1, far: 40, position: [0, 0, 6] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.domElement.addEventListener('webglcontextlost', onFail, { once: true });
        }}
      >
        <Framing />
        <Studio />
        <ambientLight intensity={0.35} color="#fff1dc" />
        <directionalLight position={[-3, 4, 5]} intensity={2} color="#fff0d6" />
        <directionalLight position={[4, -2, -3]} intensity={1} color="#ffd9a3" />
        <Ring />
        <FirstFrame onReady={onReady} />
      </Canvas>
    </div>
  );
}
