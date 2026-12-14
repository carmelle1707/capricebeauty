import type { CustomerSummaryDto } from '@caprice/types';
import { SALON_TIMEZONE } from '@/lib/format';

export const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

export const shortDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: SALON_TIMEZONE,
});

export const dateTime = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: SALON_TIMEZONE,
});

export const fullName = (c: { firstName: string; lastName: string | null }) =>
  [c.firstName, c.lastName].filter(Boolean).join(' ');

/** « 3 visites · dernière le 12 déc. 2026 » ou « Aucune visite terminée ». */
export function lastVisit(c: Pick<CustomerSummaryDto, 'visits' | 'lastVisitAt'>): string {
  if (c.visits === 0 || !c.lastVisitAt) return 'Aucune visite terminée';
  const count = c.visits === 1 ? '1 visite' : `${c.visits} visites`;
  return `${count} · dernière le ${shortDate.format(new Date(c.lastVisitAt))}`;
}
