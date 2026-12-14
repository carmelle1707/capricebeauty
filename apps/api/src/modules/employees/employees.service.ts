import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AbsenceCreatedDto, EmployeeAbsenceDto, EmployeeDto } from '@caprice/types';
import {
  type AbsenceInput,
  addDays,
  type EmployeeInput,
  salonClock,
  salonMidnight,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { fieldError } from '../../common/public-intake.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { BUSY_STATUSES, lockEmployee } from './availability.js';

type EmployeeRow = Prisma.EmployeeGetPayload<{ include: { absences: true } }>;

const notFound = () => new NotFoundException({ code: 'NOT_FOUND', message: 'Fiche introuvable.' });

/** Champs suivis par le journal d'audit. */
function auditable(row: {
  firstName: string;
  lastName: string | null;
  displayName: string;
  phone: string | null;
  jobTitle: string | null;
  color: string | null;
  isActive: boolean;
  hiredOn: Date | null;
  notes: string | null;
}) {
  return {
    firstName: row.firstName,
    lastName: row.lastName,
    displayName: row.displayName,
    phone: row.phone,
    jobTitle: row.jobTitle,
    color: row.color,
    isActive: row.isActive,
    hiredOn: row.hiredOn?.toISOString().slice(0, 10) ?? null,
    notes: row.notes,
  };
}

function data(input: EmployeeInput) {
  return {
    firstName: input.firstName,
    lastName: input.lastName,
    displayName: input.displayName,
    phone: input.phone,
    jobTitle: input.jobTitle,
    color: input.color,
    isActive: input.isActive,
    hiredOn: input.hiredOn ? new Date(`${input.hiredOn}T00:00:00Z`) : null,
    notes: input.notes,
  };
}

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async timeZone(): Promise<string> {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    return settings?.timezone ?? 'Africa/Abidjan';
  }

  /** Fiches et horaires : la direction ; la réception saisit seulement les absences. */
  private assertOwner(actor: AuthUser) {
    if (actor.role !== 'OWNER') {
      throw new ForbiddenException({
        code: 'OWNER_ONLY',
        message: 'Seule la direction crée ou modifie les fiches du personnel.',
      });
    }
  }

  private absenceDto(
    a: { id: string; startAt: Date; endAt: Date; reason: string | null },
    tz: string,
  ): EmployeeAbsenceDto {
    return {
      id: a.id,
      startDate: salonClock(a.startAt, tz).date,
      // endAt est le minuit qui suit le dernier jour.
      endDate: addDays(salonClock(a.endAt, tz).date, -1),
      reason: a.reason,
    };
  }

  private async toDtos(rows: EmployeeRow[], tz: string): Promise<EmployeeDto[]> {
    const now = new Date();
    const counts = rows.length
      ? await this.prisma.appointment.groupBy({
          by: ['employeeId'],
          where: {
            employeeId: { in: rows.map((r) => r.id) },
            status: { in: [...BUSY_STATUSES] },
            endAt: { gt: now },
          },
          _count: { _all: true },
        })
      : [];
    const byId = new Map(counts.map((c) => [c.employeeId, c._count._all]));
    return rows.map((r) => ({
      id: r.id,
      firstName: r.firstName,
      lastName: r.lastName,
      displayName: r.displayName,
      phoneE164: r.phone,
      jobTitle: r.jobTitle,
      color: r.color,
      isActive: r.isActive,
      hiredOn: r.hiredOn?.toISOString().slice(0, 10) ?? null,
      notes: r.notes,
      absences: r.absences.map((a) => this.absenceDto(a, tz)),
      upcomingAppointments: byId.get(r.id) ?? 0,
    }));
  }

  private include() {
    return {
      absences: { where: { endAt: { gt: new Date() } }, orderBy: { startAt: 'asc' } },
    } satisfies Prisma.EmployeeInclude;
  }

  private async one(id: string, tz: string): Promise<EmployeeDto> {
    const row = await this.prisma.employee.findUnique({ where: { id }, include: this.include() });
    if (!row) throw notFound();
    return (await this.toDtos([row], tz))[0]!;
  }

  /** Personnel : en activité d'abord. `activeOnly` pour les listes de choix du planning. */
  async list(activeOnly: boolean): Promise<EmployeeDto[]> {
    const tz = await this.timeZone();
    const rows = await this.prisma.employee.findMany({
      where: activeOnly ? { isActive: true } : {},
      include: this.include(),
      orderBy: [{ isActive: 'desc' }, { displayName: 'asc' }],
    });
    return this.toDtos(rows, tz);
  }

  async create(input: EmployeeInput, actor: AuthUser): Promise<EmployeeDto> {
    this.assertOwner(actor);
    const created = await this.prisma.$transaction(async (tx) => {
      const row = await tx.employee.create({ data: data(input) });
      await this.audit.log(
        {
          action: 'employee.created',
          entityType: 'Employee',
          entityId: row.id,
          after: auditable(row),
        },
        tx,
      );
      return row;
    });
    return this.one(created.id, await this.timeZone());
  }

  async update(id: string, input: EmployeeInput, actor: AuthUser): Promise<EmployeeDto> {
    this.assertOwner(actor);
    await this.prisma.$transaction(async (tx) => {
      await lockEmployee(tx, id);
      const before = await tx.employee.findUnique({ where: { id } });
      if (!before) throw notFound();
      if (before.isActive && !input.isActive) {
        const pending = await tx.appointment.count({
          where: { employeeId: id, status: { in: [...BUSY_STATUSES] }, endAt: { gt: new Date() } },
        });
        if (pending > 0) {
          throw new ConflictException({
            code: 'EMPLOYEE_HAS_APPOINTMENTS',
            message: `${before.displayName} a encore ${pending} rendez-vous à venir : attribuez-les à quelqu’un d’autre avant de la retirer du personnel.`,
          });
        }
      }
      const after = await tx.employee.update({ where: { id }, data: data(input) });
      await this.audit.log(
        {
          action: 'employee.updated',
          entityType: 'Employee',
          entityId: id,
          before: auditable(before),
          after: auditable(after),
        },
        tx,
      );
    });
    return this.one(id, await this.timeZone());
  }

  /** Absence sur des journées entières ; les rendez-vous déjà attribués sont signalés. */
  async addAbsence(id: string, input: AbsenceInput): Promise<AbsenceCreatedDto> {
    const tz = await this.timeZone();
    const today = salonClock(new Date(), tz).date;
    if (input.startDate < today) {
      throw fieldError('startDate', 'Choisissez un jour à partir d’aujourd’hui.');
    }
    if (input.endDate > addDays(today, 365)) {
      throw fieldError('endDate', 'Choisissez un jour dans les douze prochains mois.');
    }
    const startAt = salonMidnight(input.startDate, tz);
    const endAt = salonMidnight(addDays(input.endDate, 1), tz);

    const toReassign = await this.prisma.$transaction(async (tx) => {
      await lockEmployee(tx, id);
      const employee = await tx.employee.findUnique({ where: { id } });
      if (!employee) throw notFound();
      if (!employee.isActive) {
        throw fieldError(
          'startDate',
          'Cette personne ne fait plus partie du personnel en activité.',
        );
      }
      const overlap = await tx.employeeAbsence.findFirst({
        where: { employeeId: id, startAt: { lt: endAt }, endAt: { gt: startAt } },
      });
      if (overlap) {
        throw fieldError('startDate', 'Une absence couvre déjà une partie de ces jours.');
      }
      const absence = await tx.employeeAbsence.create({
        data: { employeeId: id, startAt, endAt, reason: input.reason },
      });
      await this.audit.log(
        {
          action: 'employee.absence_added',
          entityType: 'Employee',
          entityId: id,
          after: { absenceId: absence.id, ...input },
        },
        tx,
      );
      return tx.appointment.findMany({
        where: {
          employeeId: id,
          status: { in: [...BUSY_STATUSES] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
        orderBy: { startAt: 'asc' },
        select: { id: true, number: true, startAt: true },
      });
    });

    return {
      employee: await this.one(id, tz),
      toReassign: toReassign.map((a) => ({
        id: a.id,
        reference: a.number,
        startAt: a.startAt!.toISOString(),
      })),
    };
  }

  async removeAbsence(id: string, absenceId: string): Promise<EmployeeDto> {
    const tz = await this.timeZone();
    await this.prisma.$transaction(async (tx) => {
      const absence = await tx.employeeAbsence.findFirst({
        where: { id: absenceId, employeeId: id },
      });
      if (!absence) {
        throw new NotFoundException({ code: 'NOT_FOUND', message: 'Absence introuvable.' });
      }
      await tx.employeeAbsence.delete({ where: { id: absenceId } });
      await this.audit.log(
        {
          action: 'employee.absence_removed',
          entityType: 'Employee',
          entityId: id,
          before: this.absenceDto(absence, tz),
        },
        tx,
      );
    });
    return this.one(id, tz);
  }
}
