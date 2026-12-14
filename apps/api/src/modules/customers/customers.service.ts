import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CustomerCandidateDto,
  CustomerDetailDto,
  CustomerListDto,
  CustomerSummaryDto,
} from '@caprice/types';
import {
  type CustomerInput,
  type MergeCustomerInput,
  normalizePhone,
  phoneDigits,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

type Tx = Prisma.TransactionClient;

/** Au-delà, la liste est coupée : la réception affine sa recherche. */
const LIST_LIMIT = 50;
/** Seuil de ressemblance des noms (pg_trgm) pour signaler un doublon probable. */
const NAME_SIMILARITY = 0.4;

const SUMMARY_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  phoneE164: true,
  email: true,
  source: true,
  createdAt: true,
} satisfies Prisma.CustomerSelect;

type SummaryRow = Prisma.CustomerGetPayload<{ select: typeof SUMMARY_SELECT }>;

const fullName = (c: { firstName: string; lastName: string | null }) =>
  [c.firstName, c.lastName].filter(Boolean).join(' ');

const notFound = () =>
  new NotFoundException({ code: 'NOT_FOUND', message: 'Fiche cliente introuvable.' });

const duplicatePhone = (owner: { firstName: string; lastName: string | null }) =>
  new ConflictException({
    code: 'CUSTOMER_DUPLICATE',
    message: 'Ce numéro est déjà enregistré.',
    details: [{ path: 'phone', message: `Ce numéro est déjà celui de ${fullName(owner)}.` }],
  });

/** Champs suivis par le journal d'audit. */
function auditable(row: {
  firstName: string;
  lastName: string | null;
  phoneE164: string | null;
  whatsappE164: string | null;
  email: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  notes: string | null;
  marketingConsent: boolean;
}) {
  return {
    firstName: row.firstName,
    lastName: row.lastName,
    phone: row.phoneE164,
    whatsapp: row.whatsappE164,
    email: row.email,
    birthDay: row.birthDay,
    birthMonth: row.birthMonth,
    notes: row.notes,
    marketingConsent: row.marketingConsent,
  };
}

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Fiches actives (les doublons fusionnés sont exclus). Sans recherche : les plus récentes.
   * Avec recherche : chaque mot doit figurer dans le prénom, le nom ou l'e-mail ; à partir de
   * 4 chiffres, la recherche porte aussi sur le téléphone.
   */
  async list(query: string | undefined): Promise<CustomerListDto> {
    const q = (query ?? '').trim().slice(0, 80);
    let where: Prisma.CustomerWhereInput = { mergedIntoId: null };
    if (q) {
      const words = q.split(/\s+/).filter((w) => !/^\+?\d+$/.test(w));
      const digits = phoneDigits(q);
      const byName: Prisma.CustomerWhereInput[] = words.length
        ? [
            {
              AND: words.map((w) => ({
                OR: [
                  { firstName: { contains: w, mode: 'insensitive' as const } },
                  { lastName: { contains: w, mode: 'insensitive' as const } },
                  { email: { contains: w, mode: 'insensitive' as const } },
                ],
              })),
            },
          ]
        : [];
      const byPhone: Prisma.CustomerWhereInput[] = digits
        ? [{ phoneE164: { contains: digits } }, { whatsappE164: { contains: digits } }]
        : [];
      if (byName.length + byPhone.length === 0) return { data: [], truncated: false };
      where = { mergedIntoId: null, OR: [...byName, ...byPhone] };
    }
    const rows = await this.prisma.customer.findMany({
      where,
      select: SUMMARY_SELECT,
      orderBy: q
        ? [{ firstName: 'asc' }, { lastName: 'asc' }, { createdAt: 'desc' }]
        : [{ createdAt: 'desc' }],
      take: LIST_LIMIT + 1,
    });
    const page = rows.slice(0, LIST_LIMIT);
    return { data: await this.withVisits(page), truncated: rows.length > LIST_LIMIT };
  }

  /**
   * Doublons probables d'une saisie : même téléphone, même e-mail, ou nom proche. Appelé par
   * l'écran avant de créer ou de modifier une fiche.
   */
  async duplicates(params: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    email?: string;
    excludeId?: string;
  }): Promise<CustomerCandidateDto[]> {
    const phone = params.phone ? normalizePhone(params.phone) : null;
    const email = params.email?.trim().toLowerCase() || null;
    const name = [params.firstName, params.lastName]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join(' ');
    const exclude =
      params.excludeId && /^[0-9a-f-]{36}$/i.test(params.excludeId) ? params.excludeId : null;
    const reasons = new Map<string, CustomerCandidateDto['reason']>();

    if (phone) {
      const rows = await this.prisma.customer.findMany({
        where: {
          mergedIntoId: null,
          OR: [{ phoneE164: phone }, { whatsappE164: phone }],
          ...(exclude ? { id: { not: exclude } } : {}),
        },
        select: { id: true },
        take: 5,
      });
      rows.forEach((r) => reasons.set(r.id, 'PHONE'));
    }
    if (email) {
      const rows = await this.prisma.customer.findMany({
        where: { mergedIntoId: null, email, ...(exclude ? { id: { not: exclude } } : {}) },
        select: { id: true },
        take: 5,
      });
      rows.forEach((r) => reasons.has(r.id) || reasons.set(r.id, 'EMAIL'));
    }
    if (name.length >= 3) {
      const rows = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM customers
        WHERE "mergedIntoId" IS NULL
          AND (${exclude}::uuid IS NULL OR id <> ${exclude}::uuid)
          AND similarity(coalesce("firstName", '') || ' ' || coalesce("lastName", ''), ${name})
              >= ${NAME_SIMILARITY}
        ORDER BY similarity(coalesce("firstName", '') || ' ' || coalesce("lastName", ''), ${name}) DESC
        LIMIT 5`;
      rows.forEach((r) => reasons.has(r.id) || reasons.set(r.id, 'NAME'));
    }
    if (reasons.size === 0) return [];
    const rows = await this.prisma.customer.findMany({
      where: { id: { in: [...reasons.keys()] } },
      select: SUMMARY_SELECT,
    });
    const order: CustomerCandidateDto['reason'][] = ['PHONE', 'EMAIL', 'NAME'];
    return (await this.withVisits(rows))
      .map((c) => ({ ...c, reason: reasons.get(c.id)! }))
      .sort((a, b) => order.indexOf(a.reason) - order.indexOf(b.reason))
      .slice(0, 6);
  }

  async detail(id: string): Promise<CustomerDetailDto> {
    const row = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        mergedInto: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { mergedFrom: true } },
      },
    });
    if (!row) throw notFound();

    const [byStatus, upcoming, appointments, sales, orders, payments] = await Promise.all([
      this.prisma.appointment.groupBy({
        by: ['status'],
        where: { customerId: id },
        _count: { _all: true },
      }),
      this.prisma.appointment.count({
        where: {
          customerId: id,
          status: { in: ['REQUESTED', 'CONFIRMED'] },
          OR: [{ startAt: null }, { startAt: { gte: new Date() } }],
        },
      }),
      this.prisma.appointment.findMany({
        where: { customerId: id },
        orderBy: [{ startAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
        take: 100,
        select: {
          id: true,
          number: true,
          status: true,
          startAt: true,
          requestedLabel: true,
          items: { orderBy: { position: 'asc' }, select: { serviceNameSnapshot: true } },
        },
      }),
      this.prisma.sale.findMany({
        where: { customerId: id, status: { not: 'DRAFT' } },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          number: true,
          createdAt: true,
          total: true,
          amountPaid: true,
          status: true,
          settlementStatus: true,
        },
      }),
      this.prisma.order.findMany({
        where: { customerId: id },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: { id: true, number: true, createdAt: true, status: true, total: true },
      }),
      this.prisma.payment.groupBy({
        by: ['kind'],
        where: { customerId: id, status: 'VALID' },
        _sum: { amount: true },
      }),
    ]);

    const count = (status: string) => byStatus.find((s) => s.status === status)?._count._all ?? 0;
    const sum = (kind: string) => payments.find((p) => p.kind === kind)?._sum.amount ?? 0;
    const [summary] = await this.withVisits([row]);
    const refunded = (s: string) => s === 'REFUNDED' || s === 'PARTIALLY_REFUNDED';

    return {
      ...summary!,
      whatsappE164: row.whatsappE164,
      birthDay: row.birthDay,
      birthMonth: row.birthMonth,
      notes: row.notes,
      marketingConsent: row.marketingConsent,
      updatedAt: row.updatedAt.toISOString(),
      mergedInto: row.mergedInto ? { id: row.mergedInto.id, name: fullName(row.mergedInto) } : null,
      mergedFromCount: row._count.mergedFrom,
      stats: {
        upcoming,
        noShows: count('NO_SHOW'),
        cancelled: count('CANCELLED'),
        paid: sum('PAYMENT') + sum('DEPOSIT') - sum('REFUND'),
        outstanding: sales.reduce(
          (total, s) =>
            s.status === 'VOIDED' || refunded(s.settlementStatus)
              ? total
              : total + Math.max(0, s.total - s.amountPaid),
          0,
        ),
      },
      appointments: appointments.map((a) => ({
        id: a.id,
        number: a.number,
        status: a.status,
        startAt: a.startAt?.toISOString() ?? null,
        label:
          a.items.map((i) => i.serviceNameSnapshot).join(', ') || a.requestedLabel || 'À préciser',
      })),
      sales: sales.map((s) => ({
        id: s.id,
        number: s.number,
        createdAt: s.createdAt.toISOString(),
        total: s.total,
        amountPaid: s.amountPaid,
        voided: s.status === 'VOIDED',
        settlement: s.settlementStatus,
      })),
      orders: orders.map((o) => ({
        id: o.id,
        reference: o.number,
        createdAt: o.createdAt.toISOString(),
        status: o.status,
        total: o.total,
      })),
    };
  }

  async create(input: CustomerInput, actor: AuthUser): Promise<CustomerDetailDto> {
    const id = await this.prisma.$transaction(async (tx) => {
      await this.assertPhoneFree(tx, input.phone, null);
      const row = await this.insertOrConflict(() =>
        tx.customer.create({
          data: {
            ...this.fields(input),
            consentAt: input.marketingConsent ? new Date() : null,
            source: 'OTHER',
            createdById: actor.id,
          },
        }),
      );
      await this.audit.log(
        {
          action: 'customer.created',
          entityType: 'Customer',
          entityId: row.id,
          after: auditable(row),
        },
        tx,
      );
      return row.id;
    });
    return this.detail(id);
  }

  async update(id: string, input: CustomerInput): Promise<CustomerDetailDto> {
    await this.prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM customers WHERE id = ${id}::uuid FOR UPDATE`;
      if (!locked) throw notFound();
      const before = await tx.customer.findUniqueOrThrow({ where: { id } });
      if (before.mergedIntoId) {
        throw new ConflictException({
          code: 'CUSTOMER_MERGED',
          message: 'Cette fiche a été fusionnée dans une autre : modifiez la fiche conservée.',
        });
      }
      await this.assertPhoneFree(tx, input.phone, id);
      const consentAt =
        input.marketingConsent === before.marketingConsent
          ? before.consentAt
          : input.marketingConsent
            ? new Date()
            : null;
      const after = await this.insertOrConflict(() =>
        tx.customer.update({ where: { id }, data: { ...this.fields(input), consentAt } }),
      );
      await this.audit.log(
        {
          action: 'customer.updated',
          entityType: 'Customer',
          entityId: id,
          before: auditable(before),
          after: auditable(after),
        },
        tx,
      );
    });
    return this.detail(id);
  }

  /**
   * Fusion d'un doublon : tout l'historique de la fiche source (rendez-vous, tickets, paiements,
   * commandes, demandes, messages) passe sur la fiche conservée, qui récupère aussi les
   * coordonnées qui lui manquent. La source est marquée fusionnée et perd son numéro (il peut
   * ainsi passer sur la fiche conservée). La réception ne fusionne que des fiches sans paiement.
   */
  async merge(
    targetId: string,
    input: MergeCustomerInput,
    unrestricted: boolean,
  ): Promise<CustomerDetailDto> {
    if (targetId === input.sourceId) {
      throw new ConflictException({
        code: 'SAME_CUSTOMER',
        message: 'Choisissez une autre fiche que celle-ci.',
      });
    }
    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM customers WHERE id IN (${targetId}::uuid, ${input.sourceId}::uuid)
        ORDER BY id FOR UPDATE`;
      if (locked.length !== 2) throw notFound();
      const [target, source] = await Promise.all([
        tx.customer.findUniqueOrThrow({ where: { id: targetId } }),
        tx.customer.findUniqueOrThrow({ where: { id: input.sourceId } }),
      ]);
      if (target.mergedIntoId || source.mergedIntoId) {
        throw new ConflictException({
          code: 'CUSTOMER_MERGED',
          message: 'L’une des deux fiches a déjà été fusionnée.',
        });
      }
      if (!unrestricted) {
        const money = await tx.payment.count({ where: { customerId: source.id } });
        if (money > 0) {
          throw new ForbiddenException({
            code: 'MERGE_NEEDS_OWNER',
            message: 'Cette fiche a des paiements : sa fusion est réservée à la direction.',
          });
        }
      }

      const moved = { customerId: target.id };
      const where = { customerId: source.id };
      const counts = {
        appointments: (await tx.appointment.updateMany({ where, data: moved })).count,
        sales: (await tx.sale.updateMany({ where, data: moved })).count,
        payments: (await tx.payment.updateMany({ where, data: moved })).count,
        orders: (await tx.order.updateMany({ where, data: moved })).count,
        requests: (await tx.contactRequest.updateMany({ where, data: moved })).count,
        messages: (await tx.whatsAppMessageLog.updateMany({ where, data: moved })).count,
      };
      // Les doublons déjà fusionnés dans la source suivent la fiche conservée.
      await tx.customer.updateMany({
        where: { mergedIntoId: source.id },
        data: { mergedIntoId: target.id },
      });

      await tx.customer.update({
        where: { id: source.id },
        data: { mergedIntoId: target.id, phoneE164: null, archivedAt: new Date() },
      });
      const notes = [target.notes, source.notes && `Fiche fusionnée : ${source.notes}`]
        .filter(Boolean)
        .join('\n');
      const after = await tx.customer.update({
        where: { id: target.id },
        data: {
          lastName: target.lastName ?? source.lastName,
          phoneE164: target.phoneE164 ?? source.phoneE164,
          phone: target.phone ?? source.phone,
          whatsappE164: target.whatsappE164 ?? source.whatsappE164,
          email: target.email ?? source.email,
          birthDay: target.birthDay ?? source.birthDay,
          birthMonth: target.birthDay ? target.birthMonth : source.birthMonth,
          notes: notes ? notes.slice(0, 1000) : null,
        },
      });
      await this.audit.log(
        {
          action: 'customer.merged',
          entityType: 'Customer',
          entityId: target.id,
          before: { kept: auditable(target), absorbed: { id: source.id, ...auditable(source) } },
          after: { kept: auditable(after), moved: counts },
          reason: input.reason,
        },
        tx,
      );
    });
    return this.detail(targetId);
  }

  // --- Outils ------------------------------------------------------------------------------

  private fields(input: CustomerInput) {
    return {
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      phoneE164: input.phone,
      whatsappE164: input.whatsapp,
      email: input.email,
      birthDay: input.birthDay,
      birthMonth: input.birthMonth,
      notes: input.notes,
      marketingConsent: input.marketingConsent,
    };
  }

  /** Le numéro est la clé anti-doublon : il ne peut appartenir qu'à une fiche. */
  private async assertPhoneFree(tx: Tx, phone: string | null, selfId: string | null) {
    if (!phone) return;
    const owner = await tx.customer.findUnique({
      where: { phoneE164: phone },
      select: { id: true, firstName: true, lastName: true },
    });
    if (owner && owner.id !== selfId) throw duplicatePhone(owner);
  }

  /** Deux saisies simultanées du même numéro : la contrainte d'unicité tranche. */
  private async insertOrConflict<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: 'CUSTOMER_DUPLICATE',
          message: 'Ce numéro est déjà enregistré.',
          details: [
            { path: 'phone', message: 'Ce numéro vient d’être enregistré sur une autre fiche.' },
          ],
        });
      }
      throw err;
    }
  }

  /** Ajoute le nombre de visites terminées et la date de la dernière. */
  private async withVisits(rows: SummaryRow[]): Promise<CustomerSummaryDto[]> {
    if (rows.length === 0) return [];
    const visits = await this.prisma.appointment.groupBy({
      by: ['customerId'],
      where: { customerId: { in: rows.map((r) => r.id) }, status: 'COMPLETED' },
      _count: { _all: true },
      _max: { startAt: true },
    });
    return rows.map((r) => {
      const v = visits.find((x) => x.customerId === r.id);
      return {
        id: r.id,
        firstName: r.firstName,
        lastName: r.lastName,
        phoneE164: r.phoneE164,
        email: r.email,
        source: r.source,
        createdAt: r.createdAt.toISOString(),
        visits: v?._count._all ?? 0,
        lastVisitAt: v?._max.startAt?.toISOString() ?? null,
      };
    });
  }
}
