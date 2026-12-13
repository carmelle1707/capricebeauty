'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ReactNode } from 'react';

/** La scène WebGL n'est téléchargée que si `HeroRibbon` décide de l'afficher. */
const RibbonScene = dynamic(() => import('./ribbon-scene'), { ssr: false });

/** Délai minimal avant la 3D : l'arc SVG a fini de se dessiner (0,35 s + 2 s). */
const MIN_DELAY_MS = 2600;

/**
 * Ornement du coin inférieur gauche du Hero (ordinateur).
 *
 * L'arc SVG est toujours rendu : c'est lui que voient les moteurs, les appareils modestes,
 * le mode économie de données et « moins d'animations ». Sur un ordinateur capable, le
 * ruban 3D est chargé une fois la page affichée et au repos, puis prend la place de l'arc
 * par un fondu, seulement après son premier rendu réussi. Toute erreur ramène l'arc.
 */
export function HeroRibbon() {
  const [enabled, setEnabled] = useState(false);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!canRunRibbon()) return;
    let idleId: number | undefined;
    let timer: number | undefined;
    const startedAt = performance.now();

    const schedule = () => {
      const wait = Math.max(0, MIN_DELAY_MS - (performance.now() - startedAt));
      timer = window.setTimeout(() => {
        if ('requestIdleCallback' in window) {
          idleId = window.requestIdleCallback(() => setEnabled(true), { timeout: 2000 });
        } else {
          setEnabled(true);
        }
      }, wait);
    };

    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    return () => {
      window.removeEventListener('load', schedule);
      if (timer !== undefined) window.clearTimeout(timer);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
    };
  }, []);

  const showScene = enabled && !failed;
  const sceneVisible = showScene && live;

  return (
    <div
      aria-hidden="true"
      data-ribbon={sceneVisible ? '3d' : 'svg'}
      className="pointer-events-none absolute bottom-0 left-0 hidden aspect-[420/260] w-[12%] max-w-[210px] lg:block"
    >
      <GoldArc
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          sceneVisible ? 'opacity-0' : ''
        }`}
      />
      {showScene ? (
        <SceneBoundary onError={() => setFailed(true)}>
          <RibbonScene
            className={`absolute inset-0 transition-opacity duration-700 ${
              sceneVisible ? 'opacity-100' : 'opacity-0'
            }`}
            onReady={() => setLive(true)}
            onFail={() => setFailed(true)}
          />
        </SceneBoundary>
      ) : null}
    </div>
  );
}

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

/** Garde-fous : grand écran, animations acceptées, appareil confortable, WebGL 2. */
function canRunRibbon() {
  if (!window.matchMedia('(min-width: 1024px)').matches) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return false;
  }
  return true;
}

/** Une erreur de chargement ou de rendu de la scène laisse simplement l'arc SVG en place. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Arc doré de la maquette, tracé au chargement : version de repli du ruban 3D. */
function GoldArc({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 420 260" fill="none" className={className}>
      <defs>
        <linearGradient id="hero-gold" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8a5f2a" />
          <stop offset="0.45" stopColor="#d9b77d" />
          <stop offset="0.7" stopColor="#b48e57" />
          <stop offset="1" stopColor="#e8d2a6" />
        </linearGradient>
      </defs>
      <path
        d="M-10 262C40 150 150 96 300 92"
        pathLength={1}
        strokeDasharray={1}
        stroke="url(#hero-gold)"
        strokeWidth={20}
        strokeLinecap="round"
        className="animate-draw [animation-delay:0.35s]"
      />
      <path
        d="M-10 214C60 120 190 72 420 78"
        pathLength={1}
        strokeDasharray={1}
        stroke="#b48e57"
        strokeOpacity={0.55}
        strokeWidth={2.4}
        className="animate-draw [animation-delay:0.6s]"
      />
    </svg>
  );
}
