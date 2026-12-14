'use client';

import type { PublicProductCategoryDto, PublicProductDto } from '@caprice/types';
import { useMemo, useState } from 'react';
import { BagIcon, WhatsAppIcon } from '@/components/brand/icons';
import { MediaPlaceholder } from '@/components/media-placeholder';
import { Dialog } from '@/components/ui/dialog';
import { formatFcfa } from '@/lib/service-format';
import { ALL_FILTER, useHashFilter } from '@/lib/use-hash-filter';
import { FilterChips } from '../_components/filter-chips';
import { CheckoutForm, type DeliveryOption } from './checkout-form';
import { QuantityStepper } from './quantity-stepper';
import { useCart } from './use-cart';

/**
 * Boutique (planche 04, page Produits) : filtres par catégorie, cartes « Ajouter », barre
 * « Panier » en bas d'écran puis commande enregistrée et poursuivie sur WhatsApp.
 */
export function ProductShop({
  categories,
  delivery,
  whatsapp,
}: {
  categories: PublicProductCategoryDto[];
  delivery: DeliveryOption;
  /** Vrai si le salon a renseigné son numéro WhatsApp (sinon : commande enregistrée seule). */
  whatsapp: boolean;
}) {
  const { active, select } = useHashFilter(categories.map((c) => c.slug));
  const products = useMemo(() => categories.flatMap((c) => c.products), [categories]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const orderable = useMemo(() => products.filter((p) => p.available).map((p) => p.id), [products]);
  const cart = useCart(orderable);
  const [open, setOpen] = useState(false);

  const lines = cart.lines.flatMap((l) => {
    const product = byId.get(l.productId);
    return product ? [{ product, quantity: l.quantity }] : [];
  });
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.product.price, 0);
  const quantityOf = (id: string) => cart.lines.find((l) => l.productId === id)?.quantity ?? 0;

  const shown = active === ALL_FILTER ? categories : categories.filter((c) => c.slug === active);

  return (
    <>
      <FilterChips
        label="Filtrer par catégorie"
        allLabel="Tout"
        options={categories.map((c) => ({ slug: c.slug, label: c.name }))}
        active={active}
        onSelect={select}
      />

      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:mt-12 lg:grid-cols-4">
        {shown
          .flatMap((c) => c.products)
          .map((product) => (
            <li key={product.id} className="flex">
              <ProductCard
                product={product}
                quantity={quantityOf(product.id)}
                onChange={(q) => cart.setQuantity(product.id, q)}
              />
            </li>
          ))}
      </ul>

      {/* Réserve la place de la barre du panier pour qu'elle ne masque pas le bas de page. */}
      {count > 0 ? <div aria-hidden="true" className="h-28" /> : null}

      {count > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-[16px] border border-line bg-cream/95 p-3 shadow-[0_-8px_30px_-18px_rgba(58,36,24,0.45)] backdrop-blur sm:flex-row sm:items-center sm:gap-6 sm:p-4">
            <p className="flex flex-1 items-center justify-between gap-4 px-1 text-ink">
              <span className="inline-flex items-center gap-2.5 text-[15px] font-medium">
                <BagIcon className="text-[1.3rem] text-gold-deep" />
                Panier ({count})
              </span>
              <span className="text-[17px] font-semibold tabular-nums">{formatFcfa(subtotal)}</span>
            </p>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-gold-deep px-7 text-[15px] font-medium text-white transition-colors duration-300 hover:bg-espresso"
            >
              {whatsapp ? <WhatsAppIcon className="text-[1.25em]" /> : null}
              {whatsapp ? 'Commander sur WhatsApp' : 'Commander'}
            </button>
          </div>
        </div>
      ) : null}

      <Dialog
        open={open}
        title="Votre commande"
        description="Vérifiez votre panier, puis indiquez comment vous joindre."
        onClose={() => setOpen(false)}
      >
        <CheckoutForm
          lines={lines}
          subtotal={subtotal}
          delivery={delivery}
          onQuantity={(id, q) => cart.setQuantity(id, q)}
          onOrdered={() => cart.clear()}
          onClose={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}

function ProductCard({
  product,
  quantity,
  onChange,
}: {
  product: PublicProductDto;
  quantity: number;
  onChange: (quantity: number) => void;
}) {
  return (
    <article className="flex w-full flex-col overflow-hidden rounded-[14px] border border-line/80 bg-white/55">
      <MediaPlaceholder label={product.name} className="aspect-square w-full" />
      <div className="flex flex-1 flex-col px-3 pt-3.5 pb-3.5 sm:px-4 sm:pt-4 sm:pb-4">
        <h2 className="text-[14px] leading-snug font-semibold text-ink sm:text-[15px]">
          {product.name}
        </h2>
        {product.description ? (
          <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-cocoa sm:text-[13px]">
            {product.description}
          </p>
        ) : null}
        <p className="mt-2 text-[15px] font-semibold text-ink tabular-nums sm:text-[16px]">
          {formatFcfa(product.price)}
        </p>
        <div className="mt-auto pt-3">
          {!product.available ? (
            <p className="flex h-10 items-center justify-center rounded-[10px] border border-line text-[13.5px] font-medium text-muted">
              Épuisé
            </p>
          ) : quantity === 0 ? (
            <button
              type="button"
              onClick={() => onChange(1)}
              className="h-10 w-full rounded-[10px] bg-gold-deep text-[14px] font-medium text-white transition-colors duration-300 hover:bg-espresso"
            >
              Ajouter
              <span className="sr-only"> {product.name} au panier</span>
            </button>
          ) : (
            <QuantityStepper name={product.name} quantity={quantity} onChange={onChange} />
          )}
        </div>
      </div>
    </article>
  );
}
