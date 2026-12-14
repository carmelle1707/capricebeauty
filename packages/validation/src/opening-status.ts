/**
 * État d'ouverture du salon à un instant donné, calculé uniquement à partir des horaires
 * et des fermetures saisis dans les Paramètres. Rien n'est supposé : sans horaires
 * renseignés pour le jour, l'état est « inconnu » et le site n'affiche rien.
 */

export interface OpeningHourInput {
  /** 1 = lundi … 7 = dimanche */
  weekday: number;
  isClosed: boolean;
  isOnRequest: boolean;
  openMinute: number | null;
  closeMinute: number | null;
}

export interface ClosureInput {
  /** AAAA-MM-JJ */
  date: string;
  reason: string | null;
}

export type OpeningStatus =
  | { kind: 'open'; closesAt: number }
  | { kind: 'opens-later'; opensAt: number }
  | { kind: 'closed-for-the-day' }
  | { kind: 'closed-today'; reason: string | null }
  | { kind: 'on-request' }
  | { kind: 'unknown' };

export interface SalonClock {
  /** AAAA-MM-JJ dans le fuseau du salon */
  date: string;
  /** 1 = lundi … 7 = dimanche */
  weekday: number;
  /** Minutes depuis minuit dans le fuseau du salon */
  minute: number;
}

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Date, jour de la semaine et heure locale du salon pour un instant donné. */
export function salonClock(now: Date, timeZone: string): SalonClock {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    weekday: WEEKDAYS[get('weekday')] ?? 1,
    minute: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

/** Écart (ms) entre l'heure locale du fuseau et UTC à un instant donné. */
function zoneOffsetMs(instant: number, timeZone: string): number {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(instant));
  const n = (type: Intl.DateTimeFormatPartTypes) =>
    Number(p.find((x) => x.type === type)?.value ?? 0);
  const asUtc = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second'));
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** Instant UTC de minuit, heure du salon, pour une date AAAA-MM-JJ. */
export function salonMidnight(date: string, timeZone: string): Date {
  const guess = Date.parse(`${date}T00:00:00Z`);
  let start = guess - zoneOffsetMs(guess, timeZone);
  // Second passage : corrige un changement d'heure survenu entre l'estimation et minuit.
  start = guess - zoneOffsetMs(start, timeZone);
  return new Date(start);
}

/** Début et fin (exclue) d'une journée du salon, en instants UTC. */
export function salonDayBounds(date: string, timeZone: string): { start: Date; end: Date } {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return {
    start: salonMidnight(date, timeZone),
    end: salonMidnight(next.toISOString().slice(0, 10), timeZone),
  };
}

export function openingStatus(
  hours: readonly OpeningHourInput[],
  closures: readonly ClosureInput[],
  clock: SalonClock,
): OpeningStatus {
  const closure = closures.find((c) => c.date === clock.date);
  if (closure) return { kind: 'closed-today', reason: closure.reason };

  const today = hours.find((h) => h.weekday === clock.weekday);
  if (!today) return { kind: 'unknown' };
  if (today.isClosed) return { kind: 'closed-today', reason: null };
  if (today.isOnRequest) return { kind: 'on-request' };
  if (today.openMinute === null || today.closeMinute === null) return { kind: 'unknown' };

  if (clock.minute < today.openMinute) return { kind: 'opens-later', opensAt: today.openMinute };
  if (clock.minute < today.closeMinute) return { kind: 'open', closesAt: today.closeMinute };
  return { kind: 'closed-for-the-day' };
}

/** Heure à la française : 570 → « 9 h 30 », 540 → « 9 h » (espaces insécables). */
export function formatClock(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  const nbsp = String.fromCharCode(0xa0);
  return m === 0 ? `${h}${nbsp}h` : `${h}${nbsp}h${nbsp}${String(m).padStart(2, '0')}`;
}

/** Libellé court de l'état d'ouverture, `null` quand rien de fiable ne peut être dit. */
export function openingStatusLabel(status: OpeningStatus): string | null {
  switch (status.kind) {
    case 'open':
      return `Ouvert jusqu’à ${formatClock(status.closesAt)}`;
    case 'opens-later':
      return `Ouvre à ${formatClock(status.opensAt)}`;
    case 'closed-for-the-day':
      return 'Fermé pour aujourd’hui';
    case 'closed-today':
      return 'Fermé aujourd’hui';
    case 'on-request':
      return 'Aujourd’hui sur rendez-vous';
    case 'unknown':
      return null;
  }
}
