'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { BraidOrientation } from './braid-scene';
import { SceneBoundary, canRun3D } from './three-guard';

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
 * appareil capable, la scène 3D se charge ensuite, une fois la page chargée et le navigateur
 * au repos, puis prend la place de l'image par un fondu, seulement après son premier rendu
 * réussi. Toute erreur ramène l'image.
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
    // Test bon marché d'abord ; le test WebGL n'a lieu qu'au moment de charger la scène.
    if (!window.matchMedia(MEDIA[orientation]).matches) return;
    const enable = () => setEnabled(canRun3D(MEDIA[orientation]));

    // Page chargée et navigateur au repos : la 3D arrive dans les premières secondes, sans
    // attendre de geste, mais jamais avant que la page soit utilisable.
    let idleId: number | undefined;
    const start = () => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(enable, { timeout: 1500 });
      } else {
        enable();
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
      {/* Couchée sur mobile : ombre douce au sol, la tresse flotte au-dessus du crème.
          Debout sur grand écran, elle se pose sur la photo : l'ombre portée vient du parent. */}
      {orientation === 'horizontal' ? (
        <span className="absolute -bottom-[14%] left-1/2 h-[20%] w-[82%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(92,60,28,0.26),rgba(92,60,28,0.08)_60%,transparent)]" />
      ) : null}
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
