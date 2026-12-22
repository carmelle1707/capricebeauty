'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { loadScrollTrigger, onFirstGesture } from '@/lib/gsap-lazy';

/** Décalage maximal d'un plan de profondeur 1, en pixels, et inclinaison maximale, en degrés. */
const SHIFT_X = 30;
const SHIFT_Y = 14;
const TILT = 5;
/** Sans geste depuis ce délai, la scène reprend son lent mouvement continu. */
const IDLE_MS = 2500;

/**
 * Scène du Hero : un vrai relief en perspective. Chaque plan marqué `data-depth` (0 = au
 * fond, 1 = au plus près) se décale et pivote selon sa profondeur, à l'intérieur d'une scène
 * en perspective (`data-stage`) : le fond glisse à peine, le mot davantage, le modèle le plus.
 *
 * Ce qui fait bouger la scène, du plus au moins direct :
 * - la souris (ordinateur) ou le doigt posé sur la photo (téléphone) ;
 * - l'inclinaison du téléphone, là où le navigateur la donne sans demander d'autorisation ;
 * - sinon, un lent mouvement continu (boucle de 7 à 9 s), pour que le relief se voie dès
 *   l'arrivée, même sans toucher l'écran.
 *
 * Le calcul tourne image par image, seulement quand le Hero est à l'écran et l'onglet visible.
 * Au défilement, le mot monte plus vite que le modèle (GSAP, chargé au premier geste).
 * « Moins d'animations » : rien ne bouge.
 */
export function HeroScene({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current;
    if (!section) return;
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

    const stage = section.querySelector<HTMLElement>('[data-stage]');
    if (stage) stage.style.perspective = '1100px';
    const layers = Array.from(section.querySelectorAll<HTMLElement>('[data-depth]')).map((el) => ({
      el,
      depth: Number(el.dataset.depth) || 0,
    }));

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let lastInput = -Infinity;
    let visible = true;
    let frame = 0;
    const start = performance.now();

    const render = (now: number) => {
      if (now - lastInput > IDLE_MS) {
        // Boucle lente : deux sinusoïdes de périodes différentes.
        const t = (now - start) / 1000;
        target.x = Math.sin((t * Math.PI * 2) / 9) * 0.7;
        target.y = Math.sin((t * Math.PI * 2) / 7 + 1) * 0.5;
      }
      current.x += (target.x - current.x) * 0.06;
      current.y += (target.y - current.y) * 0.06;
      for (const { el, depth } of layers) {
        const dx = (current.x * SHIFT_X * depth).toFixed(2);
        const dy = (current.y * SHIFT_Y * depth).toFixed(2);
        const ry = (current.x * TILT * depth).toFixed(2);
        const rx = (-current.y * TILT * 0.6 * depth).toFixed(2);
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotateY(${ry}deg) rotateX(${rx}deg)`;
      }
      frame = visible && !document.hidden ? requestAnimationFrame(render) : 0;
    };
    const wake = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
    };

    const aim = (x: number, y: number) => {
      target.x = Math.max(-1, Math.min(1, x));
      target.y = Math.max(-1, Math.min(1, y));
      lastInput = performance.now();
      wake();
    };
    const onPointer = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      aim(((e.clientX - r.left) / r.width - 0.5) * -2, ((e.clientY - r.top) / r.height - 0.5) * -2);
    };
    // Téléphone : inclinaison gauche-droite (gamma) et avant-arrière (beta, autour de 45°).
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      aim(-e.gamma / 25, -(e.beta - 45) / 30);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      wake();
    });
    observer.observe(section);
    const onVisibility = () => wake();

    section.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('deviceorientation', onTilt, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    wake();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      section.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onTilt);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const { el } of layers) el.style.transform = '';
    };
  }, []);

  // Séparation des plans au défilement.
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const cancelSchedule = onFirstGesture(async () => {
      const { gsap } = await loadScrollTrigger();
      const section = root.current;
      if (cancelled || !section) return;
      const ctx = gsap.context(() => {
        const scrub = { trigger: section, start: 'top top', end: 'bottom top', scrub: true };
        gsap.to('[data-scroll="word"]', { yPercent: -30, ease: 'none', scrollTrigger: scrub });
        gsap.to('[data-scroll="subject"]', {
          yPercent: 4,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: scrub,
        });
        gsap.to('[data-scroll="veil"]', { opacity: 0.35, ease: 'none', scrollTrigger: scrub });
      }, section);
      cleanup = () => ctx.revert();
    });

    return () => {
      cancelled = true;
      cancelSchedule();
      cleanup?.();
    };
  }, []);

  return (
    <section
      ref={root}
      aria-label="Présentation du salon"
      className="relative isolate overflow-hidden bg-[#d9c3a0] lg:h-[max(640px,calc(100svh-7rem))]"
    >
      {children}
      {/* Voile qui assombrit la scène en la quittant (noir profond de la palette). */}
      <div
        aria-hidden="true"
        data-scroll="veil"
        className="pointer-events-none absolute inset-0 z-[1] bg-[#0e0a08] opacity-0"
      />
    </section>
  );
}
