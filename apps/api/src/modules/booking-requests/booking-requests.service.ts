import { Injectable } from '@nestjs/common';
import type { BookingRequestDto, BookingRequestResultDto } from '@caprice/types';
import {
  addDays,
  BOOKING_MAX_DAYS_AHEAD,
  type BookingRequestInput,
  salonClock,
  TIME_PREFERENCE_LABELS,
} from '@caprice/validation';
import {
  fieldError,
  findOrCreateCustomerByPhone,
  nextDocumentNumber,
  whatsAppLink,
} from '../../common/public-intake.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

/** « lundi 15 décembre » : la date telle que la cliente l'a choisie. */
function frenchDate(date: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

@Injectable()
export class BookingRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Enregistre une demande de rendez-vous du site : fiche cliente retrouvée par son numéro
   * (ou créée), rendez-vous au statut « demandé » sans créneau, puis lien WhatsApp vers le
   * salon avec le récapitulatif. Aucun créneau n'est bloqué ni promis.
   *
   * La réponse est la même que la cliente soit connue ou non : rien ne révèle qu'un numéro
   * figure déjà dans le fichier.
   */
  async create(input: BookingRequestInput): Promise<BookingRequestResultDto> {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    const timeZone = settings?.timezone ?? 'Africa/Abidjan';
    const today = salonClock(new Date(), timeZone).date;

    if (input.requestedDate) {
      if (input.requestedDate < today) {
        throw fieldError('requestedDate', 'Choisissez une date à partir d’aujourd’hui.');
      }
      if (input.requestedDate > addDays(today, BOOKING_MAX_DAYS_AHEAD)) {
        throw fieldError('requestedDate', 'Choisissez une date dans les six prochains mois.');
      }
    }

    const subject = await this.resolveSubject(input);
    const timeNote =
      input.timePreference === 'ANY' ? null : TIME_PREFERENCE_LABELS[input.timePreference];

    const appointment = await this.prisma.$transaction(async (tx) => {
      const customerId = await findOrCreateCustomerByPhone(tx, input);
      const number = await nextDocumentNumber(tx, 'RDV', Number(today.slice(0, 4)));

      const created = await tx.appointment.create({
        data: {
          number,
          customerId,
          status: 'REQUESTED',
          channel: 'WEBSITE',
          requestedDate: input.requestedDate ? new Date(`${input.requestedDate}T00:00:00Z`) : null,
          requestedTimeNote: timeNote,
          requestedLabel: subject.service ? null : subject.label,
          customerNote: input.message,
          ...(subject.service
            ? {
                items: {
                  create: {
                    serviceId: subject.service.id,
                    serviceNameSnapshot: subject.service.name,
                    priceSnapshot: subject.service.price,
                    durationMinutes: subject.service.durationMinutes,
                  },
                },
              }
            : {}),
        },
      });

      await tx.notification.create({
        data: {
          recipientRole: 'RECEPTIONIST',
          type: 'BOOKING_REQUESTED',
          title: `Nouvelle demande de rendez-vous ${number}`,
          body: `${input.firstName} · ${subject.label}`,
          data: { appointmentId: created.id },
        },
      });

      await this.audit.log(
        {
          action: 'appointment.requested',
          entityType: 'Appointment',
          entityId: created.id,
          after: { number, status: 'REQUESTED', channel: 'WEBSITE', subject: subject.label },
          actor: null,
        },
        tx,
      );

      return created;
    });

    let whatsappUrl: string | null = null;
    if (settings?.whatsappE164) {
      const lines = [
        `Bonjour ${settings.salonName}, je viens de faire une demande de rendez-vous sur le site.`,
        `Référence : ${appointment.number}`,
        `Prestation : ${subject.label}`,
        input.requestedDate ? `Date souhaitée : ${frenchDate(input.requestedDate)}` : null,
        timeNote ? `Moment : ${timeNote.toLowerCase()}` : null,
        `Nom : ${[input.firstName, input.lastName].filter(Boolean).join(' ')}`,
      ].filter(Boolean);
      const body = lines.join('\n');
      whatsappUrl = whatsAppLink(settings.whatsappE164, body);

      await this.prisma.whatsAppMessageLog.create({
        data: {
          purpose: 'BOOKING_REQUEST',
          toE164: settings.whatsappE164,
          body,
          link: whatsappUrl,
          customerId: appointment.customerId,
          appointmentId: appointment.id,
        },
      });
    }

    return { reference: appointment.number, whatsappUrl };
  }

  /** Demandes en attente de traitement, les plus récentes d'abord. */
  async listPending(): Promise<BookingRequestDto[]> {
    const rows = await this.prisma.appointment.findMany({
      where: { status: 'REQUESTED' },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, phoneE164: true } },
        items: { orderBy: { position: 'asc' } },
      },
      orderBy: { id: 'desc' },
      take: 200,
    });
    return rows.map((row) => ({
      id: row.id,
      reference: row.number,
      createdAt: row.createdAt.toISOString(),
      customer: row.customer,
      subject:
        row.items.map((item) => item.serviceNameSnapshot).join(', ') ||
        row.requestedLabel ||
        'À préciser',
      requestedDate: row.requestedDate ? row.requestedDate.toISOString().slice(0, 10) : null,
      requestedTimeNote: row.requestedTimeNote,
      message: row.customerNote,
      durationMinutes:
        row.items.reduce((sum, item) => sum + (item.durationMinutes ?? 0), 0) || null,
    }));
  }

  /** Prestation du catalogue (visible et active) ou famille demandée. */
  private async resolveSubject(input: BookingRequestInput) {
    if (input.serviceId) {
      const service = await this.prisma.service.findFirst({
        where: {
          id: input.serviceId,
          isActive: true,
          isPublic: true,
          category: { isActive: true, isPublic: true },
        },
        include: { category: { select: { name: true } } },
      });
      if (!service) throw fieldError('serviceId', 'Cette prestation n’est plus proposée.');
      return { service, label: `${service.name} (${service.category.name})` };
    }
    if (input.familySlug) {
      const family = await this.prisma.serviceCategory.findFirst({
        where: { slug: input.familySlug, isActive: true, isPublic: true },
      });
      if (!family) throw fieldError('familySlug', 'Cette famille n’est plus proposée.');
      return { service: null, label: `${family.name} (prestation à préciser)` };
    }
    return { service: null, label: 'À préciser' };
  }
}
