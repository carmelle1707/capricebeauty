'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef, type ReactNode } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Apparition des éléments `[data-reveal]` au défilement, une seule fois, par petits groupes.
 *
 * Seuls les éléments encore sous l'écran au chargement sont masqués puis révélés : ce qui
 * est déjà visible ne clignote jamais. Sans JavaScript ou avec « moins d'animations », tout
 * reste simplement affiché.
 */
export function ScrollReveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const below = gsap.utils
          .toArray<HTMLElement>('[data-reveal]')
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
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
