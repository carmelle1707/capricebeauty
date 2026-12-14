'use client';

import { ALL_FILTER } from '@/lib/use-hash-filter';

/** Pastilles de filtre des pages Prestations, Galerie et Produits (planche 04). */
export function FilterChips({
  options,
  active,
  onSelect,
  label,
  allLabel = 'Toutes',
}: {
  options: readonly { slug: string; label: string }[];
  active: string;
  onSelect: (slug: string) => void;
  label: string;
  /** Libellé de la pastille « tout afficher » (« Tout » sur la page Produits). */
  allLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 lg:mt-10 [&::-webkit-scrollbar]:hidden"
    >
      {[{ slug: ALL_FILTER, label: allLabel }, ...options].map((option) => {
        const pressed = active === option.slug;
        return (
          <button
            key={option.slug}
            type="button"
            aria-pressed={pressed}
            onClick={() => onSelect(option.slug)}
            className={`h-10 shrink-0 rounded-full border px-5 text-[14px] font-medium transition-colors duration-200 ${
              pressed
                ? 'border-espresso bg-espresso text-cream'
                : 'border-line bg-white/60 text-ink hover:border-gold-line hover:bg-white'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
