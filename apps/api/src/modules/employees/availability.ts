import { ConflictException } from '@nestjs/common';
import { fieldError } from '../../common/public-intake.js';
import type { Prisma } from '../../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

/** Statuts qui occupent le temps d'une employée (même liste que la contrainte d'exclusion). */
export const BUSY_STATUSES = ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'] as const;

/** Sérialise les attributions d'une même employée : deux réceptions ne se croisent pas. */
export async function lockEmployee(tx: Tx, employeeId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`employe:${employeeId}`}))`;
}

/**
 * Vérifie qu'une employée peut prendre ce créneau : en activité, pas absente, pas déjà occupée.
 * Messages concrets pour la réception ; la contrainte d'exclusion de la base reste la garantie finale.
 */
export async function assertEmployeeAvailable(
  tx: Tx,
  input: { employeeId: string; startAt: Date; endAt: Date; excludeAppointmentId?: string },
  timeZone: string,
): Promise<void> {
  const { employeeId, startAt, endAt } = input;
  await lockEmployee(tx, employeeId);
  const employee = await tx.employee.findUnique({ where: { id: employeeId } });
  if (!employee || !employee.isActive) {
    throw fieldError('employeeId', 'Cette personne ne fait plus partie du personnel en activité.');
  }

  const absence = await tx.employeeAbsence.findFirst({
    where: { employeeId, startAt: { lt: endAt }, endAt: { gt: startAt } },
  });
  if (absence) {
    throw fieldError('employeeId', `${employee.displayName} est absente sur ce créneau.`);
  }

  const busy = await tx.appointment.findFirst({
    where: {
      employeeId,
      status: { in: [...BUSY_STATUSES] },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
      ...(input.excludeAppointmentId ? { id: { not: input.excludeAppointmentId } } : {}),
    },
    orderBy: { startAt: 'asc' },
  });
  if (busy?.startAt && busy.endAt) {
    const hour = new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    });
    const message = `${employee.displayName} a déjà un rendez-vous de ${hour.format(busy.startAt)} à ${hour.format(busy.endAt)} (${busy.number}).`;
    throw new ConflictException({
      code: 'APPOINTMENT_CONFLICT',
      message,
      details: [{ path: 'employeeId', message }],
    });
  }
}

/** Violation de la contrainte d'exclusion `appointments_no_overlap` (filet de sécurité). */
export function isOverlapViolation(err: unknown): boolean {
  const text = `${String(err)} ${JSON.stringify((err as { meta?: unknown })?.meta ?? null)}`;
  return text.includes('appointments_no_overlap') || text.includes('23P01');
}

export const overlapConflict = () =>
  new ConflictException({
    code: 'APPOINTMENT_CONFLICT',
    message: 'Cette employée a déjà un rendez-vous sur ce créneau.',
    details: [
      { path: 'employeeId', message: 'Cette employée a déjà un rendez-vous sur ce créneau.' },
    ],
  });
