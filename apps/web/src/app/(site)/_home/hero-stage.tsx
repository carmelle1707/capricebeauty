'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MediaPlaceholder } from '@/components/media-placeholder';
import type { HeroSlide } from './hero-slides';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SLIDE_DURATION_MS = 6500;

/**
 * Scène du Hero : la photo (ou le diaporama) à droite, fondue dans le crème à gauche sur
 * ordinateur et vers le bas sur mobile, le texte par-dessus.
 *
 * GSAP pilote ce qui dépend du temps et du défilement : le fondu enchaîné entre les vues,
 * leur lente mise au point, et un léger décalage de la photo au défilement. Tout est coupé
 * quand l'utilisateur demande moins d'animations.
 */
export function HeroStage({ slides, children }: { slides: HeroSlide[]; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false);
  const count = slides.length;

  // Défilement automatique : en pause au survol ou au clavier dans le Hero, arrêté dès que
  // la visiteuse choisit une vue, jamais avec « moins d'animations ».
  useEffect(() => {
    if (count < 2 || hovered || stopped) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [count, hovered, stopped]);

  // Fondu enchaîné et mise au point de la vue active.
  useGSAP(
    () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      gsap.utils.toArray<HTMLElement>('[data-slide]').forEach((slide, i) => {
        const active = i === index;
        gsap.to(slide, {
          autoAlpha: active ? 1 : 0,
          duration: reduce ? 0 : 1.4,
          ease: 'power2.inOut',
          overwrite: 'auto',
        });
        if (active && !reduce) {
          gsap.fromTo(
            slide.firstElementChild,
            { scale: 1.06 },
            {
              scale: 1,
              duration: SLIDE_DURATION_MS / 1000 + 2,
              ease: 'power1.out',
              overwrite: 'auto',
            },
          );
        }
      });
    },
    { scope: root, dependencies: [index] },
  );

  // Parallaxe discrète de la photo au défilement (ordinateur uniquement).
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px)', () => {
        gsap.to('[data-hero-media]', {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-label="Présentation du salon"
      className="relative isolate overflow-hidden bg-cream"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
    >
      <div className="relative aspect-[16/10] w-full sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[80%]">
        <div className="absolute inset-0 overflow-hidden">
          <div data-hero-media className="absolute inset-x-0 -top-[10%] h-[110%]">
            {slides.map((slide, i) => (
              <div
                key={i}
                data-slide
                aria-hidden={i !== index}
                className={`absolute inset-0 ${i === 0 ? '' : 'invisible opacity-0'}`}
              >
                <div className="absolute inset-0">
                  {slide.kind === 'image' ? (
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      fill
                      priority={i === 0}
                      sizes="(min-width: 1024px) 80vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <MediaPlaceholder
                      label={slide.label}
                      framed={false}
                      className="h-full w-full pt-[10%] lg:justify-end lg:pr-[16%]"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Fondu vers le crème : vers le bas sur mobile, vers la gauche sur ordinateur. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -bottom-[2px] bg-linear-to-b from-transparent from-50% to-cream to-96% lg:bg-linear-to-r lg:from-cream lg:from-0% lg:via-cream/60 lg:via-30% lg:to-transparent lg:to-62%"
        />
      </div>

      <GoldArc />

      <div className="relative mx-auto max-w-[1320px] px-5 pb-12 sm:px-8 lg:flex lg:min-h-[clamp(540px,44vw,660px)] lg:items-center lg:px-14 lg:py-20">
        <div className="relative -mt-12 text-center sm:-mt-20 lg:mt-0 lg:max-w-[560px] lg:text-left">
          {children}

          {count > 1 ? (
            <div
              role="group"
              aria-label="Choisir une vue du salon"
              className="mt-6 flex animate-fade-up justify-center gap-1.5 [animation-delay:0.9s] lg:mt-12 lg:justify-start"
            >
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Vue ${i + 1} sur ${count}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => {
                    setStopped(true);
                    setIndex(i);
                  }}
                  className="group flex h-6 items-center px-0.5"
                >
                  <span className="block h-[3px] w-4 rounded-full bg-gold-line/35 transition-all duration-500 group-hover:bg-gold-line group-aria-[current=true]:w-7 group-aria-[current=true]:bg-gold" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Arc doré du coin inférieur gauche (maquette). Il sera remplacé à l'étape 2d par le
 * ruban 3D, et restera la version de repli quand la 3D n'est pas chargée.
 */
function GoldArc() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 260"
      fill="none"
      className="pointer-events-none absolute bottom-0 left-0 hidden w-[12%] max-w-[210px] lg:block"
    >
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
