'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRightIcon } from '@/components/brand/icons';

/**
 * Rangée de cartes qui défile à l'horizontale : au doigt sur mobile, avec deux flèches sur
 * ordinateur. Les flèches n'apparaissent que si tout ne tient pas à l'écran, et chacune se
 * grise en bout de rangée.
 */
export function Rail({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () =>
      setEdges({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  const scrollBy = (direction: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector('li');
    if (!el || !card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: direction * (card.clientWidth + 20),
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  const scrollable = !(edges.start && edges.end);

  return (
    <div className="relative mx-auto max-w-[1320px]">
      <ul
        ref={track}
        aria-label={label}
        className="relative flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 lg:scroll-px-14 lg:gap-5 lg:px-14 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      {scrollable ? (
        <div className="mt-6 hidden justify-end gap-2 px-14 lg:flex">
          <RailButton
            label="Cartes précédentes"
            disabled={edges.start}
            onClick={() => scrollBy(-1)}
            back
          />
          <RailButton label="Cartes suivantes" disabled={edges.end} onClick={() => scrollBy(1)} />
        </div>
      ) : null}
    </div>
  );
}

function RailButton({
  label,
  disabled,
  onClick,
  back = false,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  back?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-full border border-line bg-white/70 text-ink transition-colors hover:border-gold-line hover:bg-white disabled:opacity-35 disabled:hover:border-line"
    >
      <ArrowRightIcon className={`text-lg ${back ? 'rotate-180' : ''}`} />
    </button>
  );
}
