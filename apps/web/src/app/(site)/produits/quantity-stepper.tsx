'use client';

import { ORDER_MAX_QUANTITY } from '@caprice/validation';
import { MinusIcon, PlusIcon } from '@/components/brand/icons';

/** Quantité d'un produit dans le panier : « − » à 1 retire le produit. */
export function QuantityStepper({
  name,
  quantity,
  onChange,
  compact = false,
}: {
  name: string;
  quantity: number;
  onChange: (quantity: number) => void;
  compact?: boolean;
}) {
  const size = compact ? 'h-9 w-9' : 'h-10 w-10';
  return (
    <div
      role="group"
      aria-label={`Quantité : ${name}`}
      className={`flex items-center justify-between rounded-[10px] border border-gold-line bg-white/70 ${compact ? '' : 'w-full'}`}
    >
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        className={`${size} inline-flex items-center justify-center text-[1.1rem] text-ink hover:text-gold-deep`}
        aria-label={quantity === 1 ? `Retirer ${name} du panier` : `Diminuer la quantité : ${name}`}
      >
        <MinusIcon />
      </button>
      <span
        className="min-w-8 text-center text-[15px] font-semibold text-ink tabular-nums"
        aria-live="polite"
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= ORDER_MAX_QUANTITY}
        className={`${size} inline-flex items-center justify-center text-[1.1rem] text-ink hover:text-gold-deep disabled:opacity-40`}
        aria-label={`Augmenter la quantité : ${name}`}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
