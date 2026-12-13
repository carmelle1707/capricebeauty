'use client';

import type { ClosureDayDto, OpeningHourDto } from '@caprice/types';
import { openingStatus, openingStatusLabel, salonClock } from '@caprice/validation';
import { useSyncExternalStore } from 'react';

// L'heure courante n'est lue que dans le navigateur, à la minute près : la page reste
// pré-rendue (statique) et l'état d'ouverture est toujours juste, même page ouverte longtemps.
const subscribe = (onChange: () => void) => {
  const id = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(id);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);
const noMinuteOnServer = () => null;

export function OpeningStatus({
  hours,
  closures,
  timeZone,
  className = '',
}: {
  hours: OpeningHourDto[];
  closures: ClosureDayDto[];
  timeZone: string;
  className?: string;
}) {
  const minute = useSyncExternalStore(subscribe, currentMinute, noMinuteOnServer);
  if (minute === null) return null;
  const label = openingStatusLabel(
    openingStatus(hours, closures, salonClock(new Date(minute * 60_000), timeZone)),
  );
  return label ? <span className={className}>{label}</span> : null;
}
