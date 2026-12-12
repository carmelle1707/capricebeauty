/** Fuseau du salon : toutes les dates de l'espace de gestion y sont affichées. */
export const SALON_TIMEZONE = 'Africa/Abidjan';

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: SALON_TIMEZONE,
});

const dateLong = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC', // dates calendaires (AAAA-MM-JJ) : pas de décalage horaire
});

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

/** Date calendaire `AAAA-MM-JJ` en toutes lettres (« jeudi 1 janvier 2099 »). */
export function formatCalendarDate(isoDate: string): string {
  return dateLong.format(new Date(`${isoDate}T00:00:00.000Z`));
}

/** Affichage lisible d'un numéro E.164 ivoirien : +225 07 07 07 07 07. */
export function formatPhone(e164: string | null): string {
  if (!e164) return '';
  const ci = /^\+225(\d{10})$/.exec(e164);
  if (!ci) return e164;
  return `+225 ${ci[1]!.replace(/(\d{2})(?=\d)/g, '$1 ')}`;
}
