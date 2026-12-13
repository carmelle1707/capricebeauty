import type { PublicServiceDto } from '@caprice/types';

const fcfa = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Montant en francs CFA : « 15 000 FCFA ». */
export function formatFcfa(amount: number): string {
  return `${fcfa.format(amount)} FCFA`;
}

/** Durée lisible : 30 → « 30 min », 60 → « 1 h », 90 → « 1 h 30 ». */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}

type Priced = Pick<PublicServiceDto, 'priceType' | 'price' | 'priceMax'>;

/** Tarif d'une prestation selon son mode, ou `null` s'il n'est pas renseigné. */
export function formatServicePrice(s: Priced): string | null {
  if (s.priceType === 'ON_QUOTE') return 'Sur devis';
  if (s.price === null) return null;
  if (s.priceType === 'FROM') return `À partir de ${formatFcfa(s.price)}`;
  if (s.priceType === 'RANGE' && s.priceMax !== null) {
    return `${fcfa.format(s.price)} – ${formatFcfa(s.priceMax)}`;
  }
  return formatFcfa(s.price);
}

/** Résumé d'une famille : le plus petit tarif connu (« À partir de… ») et l'étendue des durées. */
export function summarizeCategory(services: readonly PublicServiceDto[]): {
  price: string | null;
  duration: string | null;
} {
  if (services.length === 0) return { price: null, duration: null };
  const prices = services.flatMap((s) =>
    s.priceType !== 'ON_QUOTE' && s.price !== null ? [s.price] : [],
  );
  const price =
    prices.length > 0
      ? `À partir de ${formatFcfa(Math.min(...prices))}`
      : services.every((s) => s.priceType === 'ON_QUOTE')
        ? 'Sur devis'
        : null;
  const durations = services.map((s) => s.durationMinutes);
  const min = Math.min(...durations);
  const max = Math.max(...durations);
  return {
    price,
    duration: min === max ? formatDuration(min) : `${formatDuration(min)} – ${formatDuration(max)}`,
  };
}
