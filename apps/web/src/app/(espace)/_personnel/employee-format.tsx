import type { EmployeeAbsenceDto } from '@caprice/types';

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayLong = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

const at = (date: string) => new Date(`${date}T00:00:00Z`);

/** « le lundi 21 décembre » ou « du 21 déc. au 23 déc. ». */
export function absenceLabel(a: EmployeeAbsenceDto): string {
  if (a.startDate === a.endDate) return `le ${dayLong.format(at(a.startDate))}`;
  return `du ${day.format(at(a.startDate))} au ${day.format(at(a.endDate))}`;
}

/**
 * Pastille de couleur d'une employée sur le planning. Purement décorative : le nom l'accompagne
 * toujours, la couleur n'est jamais la seule information.
 */
export function EmployeeDot({
  color,
  className = '',
}: {
  color: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2.5 shrink-0 rounded-full ${color ? '' : 'border border-cocoa/40'} ${className}`}
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}
