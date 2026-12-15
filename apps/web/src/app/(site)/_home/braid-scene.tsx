'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STRANDS, U_END, U_START, STRAND_RADIUS, axisX, axisY, braidPoint } from './braid-geometry';

/**
 * « Tresse d'or » du Hero, en WebGL : trois brins tressés en métal champagne, tenus par deux
 * bagues. La tresse tourne lentement sur elle-même, se penche vers le pointeur et tourne un
 * peu plus quand on fait défiler la page.
 *
 * Au repos, sa pose est celle de l'image fixe (public/images/hero/tresse-or-*.svg), pour que
 * le fondu de l'une à l'autre ne se remarque pas. Chargé à la demande par `hero-braid.tsx`,
 * jamais rendu côté serveur.
 */

export type BraidOrientation = 'vertical' | 'horizontal';

/** Même inclinaison que l'image fixe. */
const TILT = -0.12;
/** Hauteur visible de la scène, en unités : celle de l'image fixe (420 px à 100 px/unité). */
const VIEW_SPAN = 4.2;
const FOV = 30;

const GOLD = '#d6b27c';
const GOLD_CUFF = '#e6c993';

interface Detail {
  tubular: number;
  radial: number;
}

function buildStrands({ tubular, radial }: Detail) {
  return Array.from({ length: STRANDS }, (_, k) => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      const u = U_START + ((U_END - U_START) * i) / 120;
      points.push(new THREE.Vector3(...braidPoint(k, u)));
    }
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    return new THREE.TubeGeometry(curve, tubular, STRAND_RADIUS, radial, false);
  });
}

/** Position et orientation d'une bague, sur l'axe de la tresse. */
function cuffPose(u: number) {
  const e = 0.002;
  const dir = new THREE.Vector3(axisX(u + e) - axisX(u - e), axisY(u + e) - axisY(u - e), 0);
  return {
    position: new THREE.Vector3(axisX(u), axisY(u), 0),
    quaternion: new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.normalize(),
    ),
  };
}

/** Pointeur normalisé (-1 à 1) sur toute la fenêtre. */
function usePointer() {
  const target = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      target.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  return target;
}

function Braid({
  detail,
  pointer,
}: {
  detail: Detail;
  pointer: RefObject<{ x: number; y: number }>;
}) {
  const spin = useRef<THREE.Group>(null);
  const lean = useRef<THREE.Group>(null);
  const smooth = useRef({ x: 0, y: 0, scroll: 0 });
  const strands = useMemo(() => buildStrands(detail), [detail]);
  const cuffGeometry = useMemo(() => new THREE.CylinderGeometry(0.2, 0.2, 0.2, 40), []);
  const cuffs = useMemo(() => [cuffPose(U_START), cuffPose(U_END)], []);

  useEffect(
    () => () => {
      strands.forEach((g) => g.dispose());
      cuffGeometry.dispose();
    },
    [strands, cuffGeometry],
  );

  useFrame(({ clock }) => {
    const s = smooth.current;
    const p = pointer.current ?? { x: 0, y: 0 };
    s.x += (p.x - s.x) * 0.045;
    s.y += (p.y - s.y) * 0.045;
    s.scroll += (window.scrollY - s.scroll) * 0.08;
    if (spin.current) {
      spin.current.rotation.y = clock.elapsedTime * 0.24 + s.scroll * 0.004 + s.x * 0.5;
      spin.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.05;
    }
    if (lean.current) {
      lean.current.rotation.x = s.y * 0.16;
      lean.current.rotation.z = -s.x * 0.06;
    }
  });

  return (
    <group ref={lean}>
      <group ref={spin}>
        {strands.map((geometry, k) => (
          <mesh key={k} geometry={geometry}>
            <meshPhysicalMaterial
              color={GOLD}
              metalness={1}
              roughness={0.24}
              clearcoat={0.5}
              clearcoatRoughness={0.3}
            />
          </mesh>
        ))}
        {cuffs.map((pose, i) => (
          <mesh
            key={i}
            geometry={cuffGeometry}
            position={pose.position}
            quaternion={pose.quaternion}
          >
            <meshPhysicalMaterial color={GOLD_CUFF} metalness={1} roughness={0.18} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Lumière principale qui balaie lentement la tresse de gauche à droite : les reflets glissent
 * le long des brins, comme sur un bijou qu'on fait tourner sous une lampe.
 */
function SweepLight() {
  const light = useRef<THREE.DirectionalLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.35;
    light.current?.position.set(Math.sin(t) * 5, 4 + Math.cos(t * 0.7) * 1.5, 5);
  });
  return <directionalLight ref={light} position={[-4, 5, 5]} intensity={2.4} color="#fff0d6" />;
}

/** Reflets : un studio neutre précalculé, que l'or teinte lui-même. */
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

/** Recule la caméra pour que la scène montre toujours `VIEW_SPAN` unités sur son grand côté. */
function Framing({ orientation }: { orientation: BraidOrientation }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const visibleHeight =
      orientation === 'vertical' ? VIEW_SPAN : (VIEW_SPAN * size.height) / size.width;
    camera.position.set(0, 0, visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.updateProjectionMatrix();
  }, [camera, size, orientation]);
  return null;
}

/** Signale le premier rendu effectif, pour ne retirer l'image fixe qu'à ce moment-là. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export default function BraidScene({
  orientation,
  className,
  onReady,
  onFail,
}: {
  orientation: BraidOrientation;
  className: string;
  onReady: () => void;
  onFail: () => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const pointer = usePointer();
  const detail = useMemo<Detail>(
    () =>
      orientation === 'vertical' ? { tubular: 220, radial: 14 } : { tubular: 150, radial: 10 },
    [orientation],
  );

  // Aucun calcul quand la tresse n'est plus à l'écran.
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
        camera={{ fov: FOV, near: 0.1, far: 50, position: [0, 0, 8] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.domElement.addEventListener('webglcontextlost', onFail, { once: true });
        }}
      >
        <Framing orientation={orientation} />
        <Studio />
        <ambientLight intensity={0.3} color="#fff1dc" />
        <SweepLight />
        {/* Contre-jour chaud : détache le contour des brins du fond crème. */}
        <directionalLight position={[2, 3, -6]} intensity={1.8} color="#ffd59a" />
        <directionalLight position={[5, -2, -3]} intensity={0.9} color="#ffd9a3" />
        <group rotation={[0, 0, orientation === 'vertical' ? TILT : TILT - Math.PI / 2]}>
          <Braid detail={detail} pointer={pointer} />
        </group>
        <FirstFrame onReady={onReady} />
      </Canvas>
    </div>
  );
}
