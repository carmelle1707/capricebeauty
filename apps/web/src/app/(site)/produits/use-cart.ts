'use client';

import { ORDER_MAX_QUANTITY } from '@caprice/validation';
import { useCallback, useEffect, useState } from 'react';

export interface CartLine {
  productId: string;
  quantity: number;
}

const STORAGE_KEY = 'caprice.panier.v1';

function readStored(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (l): l is CartLine =>
        typeof l === 'object' &&
        l !== null &&
        typeof (l as CartLine).productId === 'string' &&
        Number.isInteger((l as CartLine).quantity) &&
        (l as CartLine).quantity > 0,
    );
  } catch {
    return [];
  }
}

/**
 * Panier gardé dans le navigateur (aucun compte cliente). Seuls les identifiants et quantités
 * sont stockés : prix et disponibilité viennent toujours du catalogue affiché, et le serveur
 * les revérifie à la commande. Les produits qui ne sont plus commandables sont retirés.
 */
export function useCart(orderableIds: readonly string[]) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const key = orderableIds.join('|');

  useEffect(() => {
    const orderable = new Set(key.split('|'));
    const restore = () => {
      setLines(readStored().filter((l) => orderable.has(l.productId)));
      setReady(true);
    };
    // Le stockage n'existe que dans le navigateur : lecture après le premier rendu.
    restore();
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Navigation privée ou stockage plein : le panier vit le temps de la page.
    }
  }, [lines, ready]);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    const q = Math.max(0, Math.min(ORDER_MAX_QUANTITY, quantity));
    setLines((current) => {
      const others = current.filter((l) => l.productId !== productId);
      if (q === 0) return others;
      const existing = current.find((l) => l.productId === productId);
      return existing
        ? current.map((l) => (l.productId === productId ? { productId, quantity: q } : l))
        : [...others, { productId, quantity: q }];
    });
  }, []);

  const clear = useCallback(() => setLines([]), []);

  return { lines, ready, setQuantity, clear };
}
