'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { loadScrollTrigger, onFirstGesture } from '@/lib/gsap-lazy';

/** Amplitude du décalage à la souris, en pixels, pour un plan de profondeur 1. */
const POINTER_X = 22;
const POINTER_Y = 12;

/**
 * Scène du Hero : donne du relief aux plans marqués `data-depth` (0 = immobile, 1 = au plus
 * près). Chaque plan reçoit sa part du décalage, ce qui sépare le fond, le mot et le modèle.
 *
 * - Souris (ordinateur, pointeur précis) : quelques pixels, lissés image par image, sans
 *   bibliothèque. Rien ne bouge tant que la souris ne bouge pas.
 * - Défilement : le mot monte plus vite que le modèle et le fond s'assombrit légèrement
 *   (GSAP, téléchargé au premier geste comme sur le reste du site).
 * - « Moins d'animations » : aucun des deux.
 */
export function HeroScene({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  // Parallaxe à la souris.
  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const query =
      '(prefers-reduced-motion: no-preference) and (pointer: fine) and (min-width: 1024px)';
    if (!window.matchMedia(query).matches) return;

    const layers = Array.from(section.querySelectorAll<HTMLElement>('[data-depth]')).map((el) => ({
      el,
      depth: Number(el.dataset.depth) || 0,
    }));
    let target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;

    const render = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      for (const { el, depth } of layers) {
        el.style.translate = `${(current.x * POINTER_X * depth).toFixed(2)}px ${(current.y * POINTER_Y * depth).toFixed(2)}px`;
      }
      const settled =
        Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(render);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      // Le modèle va vers la souris, le fond s'en éloigne moins : la scène pivote.
      target = {
        x: ((e.clientX - r.left) / r.width - 0.5) * -2,
        y: ((e.clientY - r.top) / r.height - 0.5) * -2,
      };
      wake();
    };
    const onLeave = () => {
      target = { x: 0, y: 0 };
      wake();
    };

    section.addEventListener('pointermove', onMove, { passive: true });
    section.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      for (const { el } of layers) el.style.translate = '';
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
        gsap.to('[data-scroll="word"]', { yPercent: -22, ease: 'none', scrollTrigger: scrub });
        gsap.to('[data-scroll="subject"]', { yPercent: 6, ease: 'none', scrollTrigger: scrub });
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
