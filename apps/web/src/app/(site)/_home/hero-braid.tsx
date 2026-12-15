'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { onFirstGesture } from '@/lib/gsap-lazy';
import type { BraidOrientation } from './braid-scene';

/** La scène WebGL n'est téléchargée que si `HeroBraid` décide de l'afficher. */
const BraidScene = dynamic(() => import('./braid-scene'), { ssr: false });

const POSTER: Record<BraidOrientation, { src: string; width: number; height: number }> = {
  vertical: { src: '/images/hero/tresse-or-v.svg', width: 260, height: 420 },
  horizontal: { src: '/images/hero/tresse-or-h.svg', width: 420, height: 170 },
};

const MEDIA: Record<BraidOrientation, string> = {
  vertical: '(min-width: 1280px)',
  horizontal: '(max-width: 1279.98px)',
};

/**
 * « Tresse d'or » du Hero : verticale entre le texte et la photo sur grand écran, couchée
 * au-dessus du titre en dessous de 1280 px.
 *
 * L'image fixe est rendue tout de suite, côté serveur : c'est elle que voient les moteurs,
 * les appareils modestes, le mode économie de données et « moins d'animations ». Sur un
 * appareil capable, la scène 3D se charge ensuite (grand écran : page chargée et au repos ;
 * sinon : premier geste, pour ne rien coûter au chargement), puis prend la place de l'image
 * par un fondu, seulement après son premier rendu réussi. Toute erreur ramène l'image.
 */
export function HeroBraid({
  orientation,
  className,
}: {
  orientation: BraidOrientation;
  className: string;
}) {
  const [enabled, setEnabled] = useState(false);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!canRunBraid(orientation)) return;
    if (orientation === 'horizontal') return onFirstGesture(() => setEnabled(true));

    let idleId: number | undefined;
    const start = () => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setEnabled(true), { timeout: 1200 });
      } else {
        setEnabled(true);
      }
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
    };
  }, [orientation]);

  const showScene = enabled && !failed;
  const sceneVisible = showScene && live;
  const poster = POSTER[orientation];

  return (
    <div aria-hidden="true" data-braid={sceneVisible ? '3d' : 'image'} className={className}>
      <Image
        src={poster.src}
        alt=""
        width={poster.width}
        height={poster.height}
        unoptimized
        loading="eager"
        className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${
          sceneVisible ? 'opacity-0' : ''
        }`}
      />
      {showScene ? (
        <SceneBoundary onError={() => setFailed(true)}>
          <BraidScene
            orientation={orientation}
            className={`absolute inset-0 transition-opacity duration-1000 ${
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

/** Garde-fous : bon format d'écran, animations acceptées, appareil confortable, WebGL 2. */
function canRunBraid(orientation: BraidOrientation) {
  if (!window.matchMedia(MEDIA[orientation]).matches) return false;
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

/** Une erreur de chargement ou de rendu de la scène laisse simplement l'image fixe en place. */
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
