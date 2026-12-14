import { describe, expect, it } from 'vitest';
import {
  formatClock,
  openingStatus,
  openingStatusLabel,
  salonClock,
  salonDayBounds,
  type OpeningHourInput,
} from './opening-status.js';

describe('salonDayBounds', () => {
  it('Abidjan (UTC toute l’année) : de minuit à minuit UTC', () => {
    const { start, end } = salonDayBounds('2026-12-14', 'Africa/Abidjan');
    expect(start.toISOString()).toBe('2026-12-14T00:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-15T00:00:00.000Z');
  });

  it('fuseau décalé : minuit local converti en UTC', () => {
    const { start } = salonDayBounds('2026-12-14', 'Africa/Lagos');
    expect(start.toISOString()).toBe('2026-12-13T23:00:00.000Z');
  });

  it('jour de changement d’heure : 23 heures', () => {
    const { start, end } = salonDayBounds('2026-03-29', 'Europe/Paris');
    expect(start.toISOString()).toBe('2026-03-28T23:00:00.000Z');
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(23);
  });
});

const monday: OpeningHourInput = {
  weekday: 1,
  isClosed: false,
  isOnRequest: false,
  openMinute: 9 * 60,
  closeMinute: 19 * 60 + 30,
};
const sunday: OpeningHourInput = {
  weekday: 7,
  isClosed: true,
  isOnRequest: false,
  openMinute: null,
  closeMinute: null,
};
const hours = [monday, sunday];
const at = (weekday: number, minute: number, date = '2026-12-14') => ({ date, weekday, minute });

describe('salonClock', () => {
  it('lit la date, le jour et l’heure dans le fuseau du salon', () => {
    // Lundi 14 décembre 2026, 23 h 50 UTC : Abidjan est à UTC+0.
    expect(salonClock(new Date('2026-12-14T23:50:00Z'), 'Africa/Abidjan')).toEqual({
      date: '2026-12-14',
      weekday: 1,
      minute: 23 * 60 + 50,
    });
  });

  it('change de jour selon le fuseau, pas selon l’heure UTC', () => {
    // Même instant à Paris (UTC+1) : déjà mardi.
    expect(salonClock(new Date('2026-12-14T23:50:00Z'), 'Europe/Paris')).toMatchObject({
      date: '2026-12-15',
      weekday: 2,
      minute: 50,
    });
  });

  it('reconnaît le dimanche comme 7e jour', () => {
    expect(salonClock(new Date('2026-12-13T10:00:00Z'), 'Africa/Abidjan').weekday).toBe(7);
  });
});

describe('openingStatus', () => {
  it('avant l’ouverture', () => {
    expect(openingStatus(hours, [], at(1, 8 * 60))).toEqual({ kind: 'opens-later', opensAt: 540 });
  });

  it('pendant les heures d’ouverture', () => {
    expect(openingStatus(hours, [], at(1, 9 * 60))).toEqual({ kind: 'open', closesAt: 1170 });
  });

  it('à l’heure de fermeture pile, le salon est fermé', () => {
    expect(openingStatus(hours, [], at(1, 1170)).kind).toBe('closed-for-the-day');
  });

  it('jour de fermeture hebdomadaire', () => {
    expect(openingStatus(hours, [], at(7, 600))).toEqual({ kind: 'closed-today', reason: null });
  });

  it('une fermeture exceptionnelle l’emporte sur les horaires', () => {
    const closures = [{ date: '2026-12-14', reason: 'Inventaire' }];
    expect(openingStatus(hours, closures, at(1, 600))).toEqual({
      kind: 'closed-today',
      reason: 'Inventaire',
    });
  });

  it('jour sur rendez-vous', () => {
    const tuesday = { ...monday, weekday: 2, isOnRequest: true };
    expect(openingStatus([tuesday], [], at(2, 600)).kind).toBe('on-request');
  });

  it('n’invente rien quand le jour n’est pas renseigné', () => {
    expect(openingStatus(hours, [], at(3, 600)).kind).toBe('unknown');
    const partial = { ...monday, closeMinute: null };
    expect(openingStatus([partial], [], at(1, 600)).kind).toBe('unknown');
    expect(openingStatusLabel({ kind: 'unknown' })).toBeNull();
  });
});

describe('formatClock', () => {
  it('écrit les heures à la française', () => {
    expect(formatClock(540)).toBe('9 h');
    expect(formatClock(1170)).toBe('19 h 30');
    expect(formatClock(9 * 60 + 5)).toBe('9 h 05');
  });
});
