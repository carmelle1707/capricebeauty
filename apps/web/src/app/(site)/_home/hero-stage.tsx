'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IllustrationTag } from '@/components/illustration-tag';
import { MediaPlaceholder } from '@/components/media-placeholder';
import { loadScrollTrigger, onFirstGesture } from '@/lib/gsap-lazy';
import { HeroBraid } from './hero-braid';
import { HeroRibbon } from './hero-ribbon';
import type { HeroSlide } from './hero-slides';

const SLIDE_DURATION_MS = 6500;

/**
 * Scène du Hero : la photo (ou le diaporama) à droite, fondue dans le crème à gauche sur
 * ordinateur et vers le bas sur mobile, le texte par-dessus.
 *
 * Le fondu enchaîné entre les vues et leur lente mise au point sont de simples transitions
 * CSS. Seul le léger décalage de la photo au défilement utilise GSAP, chargé au premier
 * geste de la visiteuse. Tout est coupé quand l'utilisateur demande moins d'animations.
 */
export function HeroStage({ slides, children }: { slides: HeroSlide[]; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [awake, setAwake] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false);
  const count = slides.length;

  // Le diaporama ne démarre qu'au premier signe de présence (souris, toucher, défilement,
  // clavier) : rien ne change sous les yeux pendant que la page se charge.
  useEffect(() => {
    if (count < 2 || awake) return;
    return onFirstGesture(() => setAwake(true));
  }, [count, awake]);

  // Défilement automatique : en pause au survol ou au clavier dans le Hero, arrêté dès que
  // la visiteuse choisit une vue, jamais avec « moins d'animations ».
  useEffect(() => {
    if (count < 2 || !awake || hovered || stopped) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [count, awake, hovered, stopped]);

  // Parallaxe discrète de la photo au défilement (ordinateur uniquement).
  useEffect(() => {
    const query = '(prefers-reduced-motion: no-preference) and (min-width: 1024px)';
    if (!window.matchMedia(query).matches) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const cancelSchedule = onFirstGesture(async () => {
      const { gsap } = await loadScrollTrigger();
      const section = root.current;
      if (cancelled || !section) return;
      const ctx = gsap.context(() => {
        gsap.to('[data-hero-media]', {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
        });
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
      className="relative isolate overflow-hidden bg-cream"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
    >
      {/* Planche 04 : le portrait occupe un peu moins de la moitié droite et se fond dans le
          crème. Les photos actuelles viennent de vidéos verticales de 325 px de large : ne pas
          élargir davantage sans photo en haute définition. */}
      <div className="relative aspect-[16/10] w-full sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[46%]">
        <div className="absolute inset-0 overflow-hidden">
          <div data-hero-media className="absolute inset-x-0 -top-[10%] h-[110%]">
            {slides.map((slide, i) => (
              <div
                key={i}
                data-slide
                aria-hidden={i !== index}
                className={`absolute inset-0 transition-[opacity,visibility] duration-[1400ms] ease-in-out motion-reduce:transition-none ${
                  i === index ? 'visible opacity-100' : 'invisible opacity-0'
                }`}
              >
                {/* Mise au point lente de la vue qui arrive ; la vue qui part garde son
                    cadrage jusqu'à la fin du fondu, puis revient à 106 % sans transition. */}
                <div
                  className={`absolute inset-0 transition-transform motion-reduce:scale-100 motion-reduce:transition-none ${
                    i === index
                      ? 'scale-100 duration-[8500ms] ease-out'
                      : 'scale-[1.06] delay-[1400ms] duration-0'
                  }`}
                >
                  {slide.kind === 'image' ? (
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      fill
                      // Première vue = LCP : chargée tout de suite, en priorité haute.
                      fetchPriority={i === 0 ? 'high' : 'auto'}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      sizes="(min-width: 1024px) 46vw, 100vw"
                      className="object-cover object-[50%_28%] lg:object-[50%_22%]"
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
          className="pointer-events-none absolute inset-x-0 top-0 -bottom-[2px] lg:-left-[2px] bg-linear-to-b from-transparent from-50% to-cream to-96% lg:bg-linear-to-r lg:from-cream lg:from-0% lg:via-cream/40 lg:via-18% lg:to-transparent lg:to-40%"
        />
        <IllustrationTag
          media={slides[index]?.kind === 'image' ? slides[index] : null}
          className="top-3 right-3 lg:top-auto lg:right-4 lg:bottom-4"
        />
      </div>

      <HeroRibbon />

      {/* Grand écran : la tresse d'or se tient dans l'espace entre le texte et la photo,
          sans jamais passer sur un visage. */}
      <HeroBraid
        orientation="vertical"
        className="pointer-events-none absolute top-1/2 left-[calc(50%+12px)] z-[1] hidden aspect-[260/420] h-[76%] -translate-x-1/2 -translate-y-1/2 animate-fade-up [animation-delay:0.4s] xl:block"
      />

      <div className="relative mx-auto max-w-[1320px] px-5 pb-12 sm:px-8 lg:flex lg:min-h-[clamp(540px,44vw,660px)] lg:items-center lg:px-14 lg:py-20">
        <div className="relative -mt-12 text-center sm:-mt-20 lg:mt-0 lg:max-w-[560px] lg:text-left">
          {/* Mobile, tablette et petit ordinateur : la même tresse, couchée au-dessus du titre. */}
          <HeroBraid
            orientation="horizontal"
            className="pointer-events-none relative mx-auto mt-6 mb-5 aspect-[420/170] w-[84%] max-w-[22rem] animate-fade-up sm:mt-10 lg:mx-0 lg:mt-0 lg:mb-6 lg:w-[340px] xl:hidden"
          />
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
