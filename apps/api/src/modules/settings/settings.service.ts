import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  ClosureDayDto,
  OpeningHourDto,
  PublicSettingsDto,
  SalonSettingsDto,
  SocialLinks,
} from '@caprice/types';
import type {
  ClosureDayInput,
  OpeningHoursInput,
  UpdateSalonSettingsInput,
} from '@caprice/validation';
import {
  Prisma,
  type ClosureDay,
  type OpeningHour,
  type SalonSettings,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

/** Identifiant de l'unique ligne de paramètres (contrainte `salon_settings_singleton`). */
const SETTINGS_ID = 1;

function toOpeningHourDto(row: OpeningHour): OpeningHourDto {
  return {
    weekday: row.weekday,
    isClosed: row.isClosed,
    isOnRequest: row.isOnRequest,
    openMinute: row.openMinute,
    closeMinute: row.closeMinute,
  };
}

function toClosureDto(row: ClosureDay): ClosureDayDto {
  return { id: row.id, date: row.date.toISOString().slice(0, 10), reason: row.reason };
}

function toSettingsDto(
  row: SalonSettings,
  openingHours: OpeningHour[],
  closures: ClosureDay[],
): SalonSettingsDto {
  return {
    salonName: row.salonName,
    tagline: row.tagline,
    addressLine: row.addressLine,
    district: row.district,
    city: row.city,
    country: row.country,
    phoneE164: row.phoneE164,
    whatsappE164: row.whatsappE164,
    email: row.email,
    googleMapsUrl: row.googleMapsUrl,
    latitude: row.latitude,
    longitude: row.longitude,
    socialLinks: (row.socialLinks ?? {}) as SocialLinks,
    currency: row.currency,
    timezone: row.timezone,
    locale: row.locale,
    bookingMinNoticeHours: row.bookingMinNoticeHours,
    bookingMaxDaysAhead: row.bookingMaxDaysAhead,
    slotStepMinutes: row.slotStepMinutes,
    deliveryEnabled: row.deliveryEnabled,
    defaultDeliveryFee: row.defaultDeliveryFee,
    receptionistMaxDiscountPercent: row.receptionistMaxDiscountPercent,
    receptionistCanVoidSameDay: row.receptionistCanVoidSameDay,
    receiptFooter: row.receiptFooter,
    updatedAt: row.updatedAt.toISOString(),
    openingHours: openingHours.map(toOpeningHourDto),
    closures: closures.map(toClosureDto),
  };
}

/** Date AAAA-MM-JJ du jour dans le fuseau du salon. */
function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async get(): Promise<SalonSettingsDto> {
    const [settings, openingHours, closures] = await Promise.all([
      this.prisma.salonSettings.findUnique({ where: { id: SETTINGS_ID } }),
      this.prisma.openingHour.findMany({ orderBy: { weekday: 'asc' } }),
      this.prisma.closureDay.findMany({ orderBy: { date: 'asc' } }),
    ]);
    if (!settings) {
      // La ligne est créée par la migration `settings_defaults` : son absence est une erreur d'installation.
      throw new ServiceUnavailableException({
        code: 'SETTINGS_MISSING',
        message: 'Les paramètres du salon ne sont pas initialisés.',
      });
    }
    return toSettingsDto(settings, openingHours, closures);
  }

  /**
   * Version publique : coordonnées, horaires et noms des moyens de paiement actifs, sans règle
   * interne ni fermetures passées.
   */
  async getPublic(): Promise<PublicSettingsDto> {
    const [s, methods] = await Promise.all([
      this.get(),
      this.prisma.paymentMethod.findMany({
        where: { isActive: true },
        orderBy: [{ position: 'asc' }, { label: 'asc' }],
        select: { label: true, type: true },
      }),
    ]);
    const today = todayIn(s.timezone);
    return {
      salonName: s.salonName,
      tagline: s.tagline,
      addressLine: s.addressLine,
      district: s.district,
      city: s.city,
      country: s.country,
      phoneE164: s.phoneE164,
      whatsappE164: s.whatsappE164,
      email: s.email,
      googleMapsUrl: s.googleMapsUrl,
      latitude: s.latitude,
      longitude: s.longitude,
      socialLinks: s.socialLinks,
      currency: s.currency,
      timezone: s.timezone,
      locale: s.locale,
      deliveryEnabled: s.deliveryEnabled,
      defaultDeliveryFee: s.deliveryEnabled ? s.defaultDeliveryFee : null,
      openingHours: s.openingHours,
      closures: s.closures.filter((c) => c.date >= today),
      paymentMethods: methods,
    };
  }

  async update(input: UpdateSalonSettingsInput, actorId: string): Promise<SalonSettingsDto> {
    const before = await this.get();
    const { socialLinks, ...rest } = input;
    await this.prisma.$transaction(async (tx) => {
      await tx.salonSettings.update({
        where: { id: SETTINGS_ID },
        data: {
          ...rest,
          ...(socialLinks !== undefined ? { socialLinks: socialLinks } : {}),
          updatedById: actorId,
        },
      });
      const changedKeys = Object.keys(input) as (keyof UpdateSalonSettingsInput)[];
      await this.audit.log(
        {
          action: 'settings.updated',
          entityType: 'SalonSettings',
          entityId: String(SETTINGS_ID),
          before: Object.fromEntries(changedKeys.map((k) => [k, before[k]])),
          after: input,
        },
        tx,
      );
    });
    return this.get();
  }

  async replaceOpeningHours(input: OpeningHoursInput): Promise<OpeningHourDto[]> {
    const before = await this.prisma.openingHour.findMany({ orderBy: { weekday: 'asc' } });
    const rows = await this.prisma.$transaction(async (tx) => {
      for (const day of input) {
        const data = {
          isClosed: day.isClosed,
          isOnRequest: day.isOnRequest,
          // Un jour fermé ou sur demande ne garde pas d'heures fantômes.
          openMinute: day.isClosed || day.isOnRequest ? null : day.openMinute,
          closeMinute: day.isClosed || day.isOnRequest ? null : day.closeMinute,
        };
        await tx.openingHour.upsert({
          where: { weekday: day.weekday },
          create: { weekday: day.weekday, ...data },
          update: data,
        });
      }
      const after = await tx.openingHour.findMany({ orderBy: { weekday: 'asc' } });
      await this.audit.log(
        {
          action: 'settings.opening_hours_replaced',
          entityType: 'OpeningHour',
          before: before.map(toOpeningHourDto),
          after: after.map(toOpeningHourDto),
        },
        tx,
      );
      return after;
    });
    return rows.map(toOpeningHourDto);
  }

  async addClosure(input: ClosureDayInput): Promise<ClosureDayDto> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.closureDay.create({
          data: { date: new Date(`${input.date}T00:00:00.000Z`), reason: input.reason ?? null },
        });
        const dto = toClosureDto(row);
        await this.audit.log(
          {
            action: 'settings.closure_added',
            entityType: 'ClosureDay',
            entityId: row.id,
            after: dto,
          },
          tx,
        );
        return dto;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'CLOSURE_EXISTS',
          message: 'Une fermeture est déjà enregistrée à cette date.',
        });
      }
      throw error;
    }
  }

  async removeClosure(id: string): Promise<void> {
    const row = await this.prisma.closureDay.findUnique({ where: { id } });
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Fermeture introuvable.' });
    await this.prisma.$transaction(async (tx) => {
      await tx.closureDay.delete({ where: { id } });
      await this.audit.log(
        {
          action: 'settings.closure_removed',
          entityType: 'ClosureDay',
          entityId: id,
          before: toClosureDto(row),
        },
        tx,
      );
    });
  }
}
