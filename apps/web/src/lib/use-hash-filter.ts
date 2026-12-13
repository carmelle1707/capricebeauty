'use client';

import { useEffect, useState } from 'react';

export const ALL_FILTER = 'toutes';

/**
 * Filtre par famille synchronisé avec l'ancre de l'adresse (`/galerie#onglerie`) : un lien
 * peut ouvrir la page déjà filtrée, et le filtre choisi se partage tel quel.
 */
export function useHashFilter(slugs: readonly string[]) {
  const [active, setActive] = useState<string>(ALL_FILTER);
  const key = slugs.join('|');

  useEffect(() => {
    const known = key.split('|');
    const fromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      setActive(known.includes(slug) ? slug : ALL_FILTER);
    };
    // L'ancre n'existe que dans le navigateur : lecture après le premier rendu.
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [key]);

  function select(slug: string) {
    setActive(slug);
    const url = slug === ALL_FILTER ? window.location.pathname : `#${slug}`;
    window.history.replaceState(null, '', url);
  }

  return { active, select };
}
