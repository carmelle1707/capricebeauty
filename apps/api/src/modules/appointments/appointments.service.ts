import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type DayAppointmentsDto,
  hasPermission,
  type Role,
  type TodayAppointmentDto,
} from '@caprice/types';
import {
  addDays,
  type AppointmentStatusInput,
  type AssignEmployeeInput,
  canTransition,
  type CreateAppointmentInput,
  minutesOf,
  salonClock,
  salonDayBounds,
  salonMidnight,
  type ScheduleAppointmentInput,
} from '@caprice/validation';
import type { Prisma } from '../../generated/prisma/client.js';
import { fieldError, nextDocumentNumber } from '../../common/public-intake.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import {
  assertEmployeeAvailable,
  BUSY_STATUSES,
  isOverlapViolation,
  overlapConflict,
} from '../employees/availability.js';
import { APPOINTMENT_INCLUDE, toAppointmentDto } from './appointment-dto.js';

type Tx = Prisma.TransactionClient;

/** Horizon de planification de la réception. */
const MAX_DAYS_AHEAD = 365;

const notFound = () =>
  new NotFoundException({ code: 'NOT_FOUND', message: 'Rendez-vous introuvable.' });

const changed = () =>
  new ConflictException({
    code: 'STALE_STATE',
    message: 'Ce rendez-vous a été modifié entre-temps. Rechargez la page.',
  });

/** Horodatage enregistré à chaque étape du parcours. */
function stepData(
  input: AppointmentStatusInput,
  userId: string,
  now: Date,
): Prisma.AppointmentUncheckedUpdateManyInput {
  switch (input.status) {
    case 'CHECKED_IN':
      return { status: 'CHECKED_IN', checkedInAt: now };
    case 'IN_PROGRESS':
      return { status: 'IN_PROGRESS', startedAt: now };
    case 'COMPLETED':
      return { status: 'COMPLETED', completedAt: now };
    case 'NO_SHOW':
      return { status: 'NO_SHOW', noShowAt: now };
    case 'CANCELLED':
      return {
        status: 'CANCELLED',
        cancelledAt: now,
        cancellationReason: input.reason,
        cancelledById: userId,
      };
  }
}

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async clock() {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    const timeZone = settings?.timezone ?? 'Africa/Abidjan';
    return { timeZone, today: salonClock(new Date(), timeZone).date };
  }

  /**
   * Écrit un rendez-vous attribué : vérifie d'abord l'employée (absence, chevauchement), et
   * traduit la contrainte d'exclusion de la base si deux saisies se croisent malgré tout.
   */
  private async withEmployee<T>(
    tx: Tx,
    slot: { employeeId: string | null; startAt: Date; endAt: Date; excludeAppointmentId?: string },
    timeZone: string,
    write: () => Promise<T>,
  ): Promise<T> {
    if (slot.employeeId) {
      await assertEmployeeAvailable(tx, { ...slot, employeeId: slot.employeeId }, timeZone);
    }
    try {
      return await write();
    } catch (err) {
      if (isOverlapViolation(err)) throw overlapConflict();
      throw err;
    }
  }

  /** Créneau en UTC à partir du jour et de l'heure du salon ; refuse les jours passés. */
  private async slot(input: ScheduleAppointmentInput) {
    const { timeZone, today } = await this.clock();
    if (input.date < today) throw fieldError('date', 'Choisissez une date à partir d’aujourd’hui.');
    if (input.date > addDays(today, MAX_DAYS_AHEAD)) {
      throw fieldError('date', 'Choisissez une date dans les douze prochains mois.');
    }
    const startAt = new Date(
      salonMidnight(input.date, timeZone).getTime() + minutesOf(input.time) * 60_000,
    );
    const endAt = new Date(startAt.getTime() + input.durationMinutes * 60_000);
    return { startAt, endAt, today, timeZone };
  }

  /** Rendez-vous d'une journée (par défaut aujourd'hui), demandes non planifiées exclues. */
  async day(date: string | undefined): Promise<DayAppointmentsDto> {
    const { timeZone, today } = await this.clock();
    const target = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
    const { start, end } = salonDayBounds(target, timeZone);
    const rows = await this.prisma.appointment.findMany({
      where: { startAt: { gte: start, lt: end }, status: { not: 'REQUESTED' } },
      include: APPOINTMENT_INCLUDE,
      orderBy: [{ startAt: 'asc' }, { number: 'asc' }],
      take: 300,
    });
    return { date: target, today, timeZone, appointments: rows.map(toAppointmentDto) };
  }

  /** Confirme une demande du site sur le créneau convenu avec la cliente. */
  async schedule(id: string, input: ScheduleAppointmentInput): Promise<TodayAppointmentDto> {
    const { startAt, endAt, timeZone } = await this.slot(input);
    const employeeId = input.employeeId;
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.appointment.findUnique({ where: { id } });
      if (!before) throw notFound();
      if (before.status !== 'REQUESTED') {
        throw new ConflictException({
          code: 'ALREADY_SCHEDULED',
          message: 'Cette demande a déjà été traitée.',
        });
      }
      const { count } = await this.withEmployee(tx, { employeeId, startAt, endAt }, timeZone, () =>
        tx.appointment.updateMany({
          where: { id, status: 'REQUESTED' },
          data: { status: 'CONFIRMED', startAt, endAt, employeeId },
        }),
      );
      if (count === 0) throw changed();
      await this.audit.log(
        {
          action: 'appointment.scheduled',
          entityType: 'Appointment',
          entityId: id,
          before: { status: before.status },
          after: {
            status: 'CONFIRMED',
            startAt: startAt.toISOString(),
            endAt: endAt.toISOString(),
            employeeId,
          },
        },
        tx,
      );
      return toAppointmentDto(
        await tx.appointment.findUniqueOrThrow({ where: { id }, include: APPOINTMENT_INCLUDE }),
      );
    });
  }

  /** Attribue le rendez-vous à une employée, la change, ou le laisse « pas encore attribué ». */
  async assign(id: string, input: AssignEmployeeInput): Promise<TodayAppointmentDto> {
    const { timeZone } = await this.clock();
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.appointment.findUnique({ where: { id } });
      if (!before) throw notFound();
      if (!BUSY_STATUSES.includes(before.status as (typeof BUSY_STATUSES)[number])) {
        throw new ConflictException({
          code: 'NOT_ASSIGNABLE',
          message: 'Seul un rendez-vous confirmé ou en cours peut être attribué.',
        });
      }
      if (before.employeeId === input.employeeId) {
        return toAppointmentDto(
          await tx.appointment.findUniqueOrThrow({ where: { id }, include: APPOINTMENT_INCLUDE }),
        );
      }
      const { count } = await this.withEmployee(
        tx,
        {
          employeeId: input.employeeId,
          startAt: before.startAt!,
          endAt: before.endAt!,
          excludeAppointmentId: id,
        },
        timeZone,
        () =>
          tx.appointment.updateMany({
            where: { id, status: before.status, employeeId: before.employeeId },
            data: { employeeId: input.employeeId },
          }),
      );
      if (count === 0) throw changed();
      await this.audit.log(
        {
          action: 'appointment.assigned',
          entityType: 'Appointment',
          entityId: id,
          before: { employeeId: before.employeeId },
          after: { employeeId: input.employeeId },
        },
        tx,
      );
      return toAppointmentDto(
        await tx.appointment.findUniqueOrThrow({ where: { id }, include: APPOINTMENT_INCLUDE }),
      );
    });
  }

  /**
   * Rendez-vous pris par téléphone, sur place ou par message : fiche cliente retrouvée par
   * son numéro (sans la modifier) ou créée, rendez-vous confirmé sur le créneau saisi.
   */
  async create(input: CreateAppointmentInput): Promise<TodayAppointmentDto> {
    const { startAt, endAt, today, timeZone } = await this.slot(input);
    const employeeId = input.employeeId;
    const service = input.serviceId
      ? await this.prisma.service.findFirst({ where: { id: input.serviceId, isActive: true } })
      : null;
    if (input.serviceId && !service) {
      throw fieldError('serviceId', 'Cette prestation n’est plus proposée.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.customer.createMany({
        data: [
          {
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone,
            phoneE164: input.phone,
            whatsappE164: input.phone,
            source: input.channel,
          },
        ],
        skipDuplicates: true,
      });
      const customer = await tx.customer.findUniqueOrThrow({ where: { phoneE164: input.phone } });
      const number = await nextDocumentNumber(tx, 'RDV', Number(today.slice(0, 4)));

      const created = await this.withEmployee(tx, { employeeId, startAt, endAt }, timeZone, () =>
        tx.appointment.create({
          data: {
            number,
            customerId: customer.mergedIntoId ?? customer.id,
            status: 'CONFIRMED',
            channel: input.channel,
            startAt,
            endAt,
            employeeId,
            requestedLabel: service ? null : input.label,
            internalNote: input.note,
            ...(service
              ? {
                  items: {
                    create: {
                      serviceId: service.id,
                      serviceNameSnapshot: service.name,
                      priceSnapshot: service.price,
                      durationMinutes: input.durationMinutes,
                    },
                  },
                }
              : {}),
          },
          include: APPOINTMENT_INCLUDE,
        }),
      );

      await this.audit.log(
        {
          action: 'appointment.created',
          entityType: 'Appointment',
          entityId: created.id,
          after: {
            number,
            status: 'CONFIRMED',
            channel: input.channel,
            startAt: startAt.toISOString(),
            endAt: endAt.toISOString(),
            employeeId,
          },
        },
        tx,
      );
      return toAppointmentDto(created);
    });
  }

  /** Arrivée, début, fin, annulation (avec motif) ou absence, dans l'ordre du parcours. */
  async changeStatus(
    id: string,
    input: AppointmentStatusInput,
    user: { id: string; role: Role },
  ): Promise<TodayAppointmentDto> {
    if (input.status === 'CANCELLED' && !hasPermission(user.role, 'appointments:cancel')) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Annulation non autorisée.' });
    }
    if (input.status === 'NO_SHOW' && !hasPermission(user.role, 'appointments:no-show')) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Action non autorisée.' });
    }

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.appointment.findUnique({ where: { id } });
      if (!before) throw notFound();
      if (!canTransition(before.status, input.status)) {
        throw new ConflictException({
          code: 'INVALID_TRANSITION',
          message: 'Ce changement de statut n’est pas possible pour ce rendez-vous.',
        });
      }
      const { count } = await tx.appointment.updateMany({
        where: { id, status: before.status },
        data: stepData(input, user.id, new Date()),
      });
      if (count === 0) throw changed();
      await this.audit.log(
        {
          action: `appointment.${input.status.toLowerCase()}`,
          entityType: 'Appointment',
          entityId: id,
          before: { status: before.status },
          after: { status: input.status },
          reason: input.reason,
        },
        tx,
      );
      return toAppointmentDto(
        await tx.appointment.findUniqueOrThrow({ where: { id }, include: APPOINTMENT_INCLUDE }),
      );
    });
  }
}
