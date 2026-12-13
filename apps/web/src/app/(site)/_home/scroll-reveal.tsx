'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { loadScrollTrigger, onFirstGesture } from '@/lib/gsap-lazy';

/**
 * Apparition des éléments `[data-reveal]` au défilement, une seule fois, par petits groupes.
 *
 * GSAP est chargé au premier geste (défilement, souris, toucher, clavier). Seuls les
 * éléments encore sous l'écran à ce moment-là sont masqués puis révélés : ce qui est déjà
 * visible ne clignote jamais. Sans JavaScript ou avec « moins d'animations », tout reste
 * simplement affiché.
 */
export function ScrollReveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const cancelSchedule = onFirstGesture(async () => {
      const { gsap, ScrollTrigger } = await loadScrollTrigger();
      const scope = root.current;
      if (cancelled || !scope) return;

      const ctx = gsap.context(() => {
        const below = gsap.utils
          .toArray<HTMLElement>('[data-reveal]', scope)
          .filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
        if (below.length === 0) return;

        gsap.set(below, { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch(below, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.9,
              ease: 'power3.out',
              stagger: 0.09,
              overwrite: true,
            }),
        });
      }, scope);
      cleanup = () => ctx.revert();
    });

    return () => {
      cancelled = true;
      cancelSchedule();
      cleanup?.();
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
