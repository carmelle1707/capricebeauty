'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { loadScrollTrigger, onFirstGesture } from '@/lib/gsap-lazy';

/** Fond crème de la page, puis champagne à l'approche de l'appel à la réservation. */
const CREAM = '#fbf2eb';
const CHAMPAGNE = '#f5e8d9';

/**
 * Mouvements de l'accueil liés au défilement, tous joués une seule fois sauf les deux
 * derniers, qui suivent le défilement :
 * - `[data-reveal]` : apparition par petits groupes ;
 * - `[data-curtain]` : la photo se découvre de bas en haut, en se posant ;
 * - `[data-draw]` : un fil d'or se trace (`GoldThread`) ;
 * - le fond passe du crème au champagne avant l'appel à la réservation (`[data-tone-end]`).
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
        const isBelow = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

        const below = gsap.utils.toArray<HTMLElement>('[data-reveal]', scope).filter(isBelow);
        if (below.length > 0) {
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
        }

        gsap.utils
          .toArray<HTMLElement>('[data-curtain]', scope)
          .filter(isBelow)
          .forEach((el) => {
            const img = el.querySelector('img');
            gsap.set(el, { clipPath: 'inset(100% 0% 0% 0%)' });
            if (img) gsap.set(img, { scale: 1.12 });
            ScrollTrigger.create({
              trigger: el,
              start: 'top 88%',
              once: true,
              onEnter: () => {
                gsap.to(el, {
                  clipPath: 'inset(0% 0% 0% 0%)',
                  duration: 1.15,
                  ease: 'power3.inOut',
                });
                if (img) gsap.to(img, { scale: 1, duration: 1.6, ease: 'power3.out' });
              },
            });
          });

        gsap.utils.toArray<SVGPathElement>('[data-draw]', scope).forEach((path) => {
          const end = path.parentElement?.querySelector('[data-draw-end]');
          const tl = gsap.timeline({
            scrollTrigger: { trigger: path, start: 'top 92%', end: 'bottom 55%', scrub: 0.6 },
          });
          tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none' });
          if (end)
            tl.fromTo(
              end,
              { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 0%' },
              { autoAlpha: 1, scale: 1, duration: 0.2 },
            );
        });

        const toneEnd = scope.querySelector('[data-tone-end]');
        if (toneEnd) {
          gsap.fromTo(
            scope,
            { backgroundColor: CREAM },
            {
              backgroundColor: CHAMPAGNE,
              ease: 'none',
              scrollTrigger: { trigger: toneEnd, start: 'top 95%', end: 'top 35%', scrub: true },
            },
          );
        }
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
