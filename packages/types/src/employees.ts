/** Absence d'une employée, sur des journées entières (bornes incluses, AAAA-MM-JJ). */
export interface EmployeeAbsenceDto {
  id: string;
  startDate: string;
  endDate: string;
  reason: string | null;
}

/** Fiche d'une employée, telle qu'elle s'affiche dans « Personnel ». */
export interface EmployeeDto {
  id: string;
  firstName: string;
  lastName: string | null;
  /** Nom court affiché sur le planning. */
  displayName: string;
  phoneE164: string | null;
  jobTitle: string | null;
  /** Couleur du planning (#RRGGBB), parmi la palette fixe. */
  color: string | null;
  isActive: boolean;
  /** AAAA-MM-JJ. */
  hiredOn: string | null;
  notes: string | null;
  /** Absences en cours ou à venir, de la plus proche à la plus lointaine. */
  absences: EmployeeAbsenceDto[];
  /** Rendez-vous actifs à venir qui lui sont attribués. */
  upcomingAppointments: number;
}

/** Résultat d'un ajout d'absence : les rendez-vous déjà attribués sur la période sont signalés. */
export interface AbsenceCreatedDto {
  employee: EmployeeDto;
  /** Rendez-vous actifs de cette employée pendant l'absence, à réattribuer. */
  toReassign: { id: string; reference: string; startAt: string }[];
}
