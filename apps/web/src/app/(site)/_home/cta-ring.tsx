'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SceneBoundary, canRun3D } from './three-guard';

/** La scène WebGL n'est téléchargée qu'à l'approche de la section. */
const RingScene = dynamic(() => import('./ring-scene'), { ssr: false });

/**
 * Anneau d'or autour du bouton de réservation. Une ellipse dessinée est rendue tout de
 * suite ; sur un appareil capable, l'anneau 3D se charge quand la section approche de
 * l'écran, puis la remplace par un fondu après son premier rendu. Le bouton reste au-dessus
 * et entièrement cliquable.
 */
export function CtaRing({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        setEnabled(canRun3D('all'));
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const showScene = enabled && !failed;
  const sceneVisible = showScene && live;

  return (
    <div ref={root} className="relative isolate inline-flex">
      <div
        aria-hidden="true"
        data-ring={sceneVisible ? '3d' : 'image'}
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-[11/5] w-[calc(100%+4.5rem)] -translate-x-1/2 sm:w-[calc(100%+7rem)] -translate-y-1/2"
      >
        <svg
          viewBox="0 0 220 100"
          fill="none"
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${
            sceneVisible ? 'opacity-0' : ''
          }`}
        >
          <defs>
            <linearGradient id="cta-ring-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e8d2a6" />
              <stop offset="0.5" stopColor="#b48e57" />
              <stop offset="1" stopColor="#d9b77d" />
            </linearGradient>
          </defs>
          <ellipse
            cx="110"
            cy="50"
            rx="91.7"
            ry="37.4"
            transform="rotate(-5.7 110 50)"
            stroke="url(#cta-ring-gold)"
            strokeWidth="2.2"
          />
        </svg>
        {showScene ? (
          <SceneBoundary onError={() => setFailed(true)}>
            <RingScene
              className={`absolute inset-0 transition-opacity duration-1000 ${
                sceneVisible ? 'opacity-100' : 'opacity-0'
              }`}
              onReady={() => setLive(true)}
              onFail={() => setFailed(true)}
            />
          </SceneBoundary>
        ) : null}
      </div>
      {children}
    </div>
  );
}
