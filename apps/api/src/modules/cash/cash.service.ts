import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  CashClosureDto,
  CashDayDto,
  PaymentDto,
  PaymentMethodDto,
  SaleDto,
} from '@caprice/types';
import {
  type CloseCashDayInput,
  type CreatePaymentInput,
  expectedCashOf,
  type CreateSaleInput,
  type OrderPaymentInput,
  type PaymentMethodInput,
  type RefundInput,
  salonClock,
  salonDayBounds,
  settlementOf,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { fieldError, nextDocumentNumber } from '../../common/public-intake.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import {
  fcfa,
  isRefunded,
  PAYMENT_INCLUDE,
  SALE_INCLUDE,
  toPaymentDto,
  toSaleDto,
  totalsOf,
} from './cash-dto.js';

type Tx = Prisma.TransactionClient;

const notFound = (what: string) =>
  new NotFoundException({ code: 'NOT_FOUND', message: `${what} introuvable.` });
const conflict = (code: string, message: string) => new ConflictException({ code, message });

/** Date calendaire `AAAA-MM-JJ` pour une colonne `@db.Date`. */
const calendarDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

/** Mouvements d'espèces valides (moyens de type « Espèces »). */
const cashMovements = (
  payments: { status: string; kind: string; amount: number; method: { type: string } }[],
) =>
  payments
    .filter((p) => p.status === 'VALID' && p.method.type === 'CASH')
    .map((p) => ({ kind: p.kind as 'PAYMENT' | 'DEPOSIT' | 'REFUND', amount: p.amount }));

function toClosureDto(
  date: string,
  row: {
    closedAt: Date;
    closedBy: { displayName: string };
    openingFloat: number;
    expectedCash: number;
    countedCash: number;
    difference: number;
    note: string | null;
  },
  detailed: boolean,
): CashClosureDto {
  return {
    date,
    closedAt: row.closedAt.toISOString(),
    closedBy: row.closedBy.displayName,
    openingFloat: detailed ? row.openingFloat : null,
    expectedCash: detailed ? row.expectedCash : null,
    countedCash: detailed ? row.countedCash : null,
    difference: detailed ? row.difference : null,
    note: detailed ? row.note : null,
  };
}

/** Un rendez-vous dans l'un de ces statuts ne s'encaisse pas. */
const NOT_BILLABLE = ['REQUESTED', 'CANCELLED', 'NO_SHOW'];
/** Plus d'acompte possible une fois le rendez-vous clos. */
const NO_DEPOSIT = ['CANCELLED', 'NO_SHOW', 'COMPLETED'];

@Injectable()
export class CashService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async clock() {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    const timeZone = settings?.timezone ?? 'Africa/Abidjan';
    return {
      timeZone,
      today: salonClock(new Date(), timeZone).date,
      // Règles de caisse (Paramètres) : ce que la réception peut faire seule.
      rules: {
        maxDiscountPercent: settings?.receptionistMaxDiscountPercent ?? null,
        canVoidSameDay: settings?.receptionistCanVoidSameDay ?? false,
      },
    };
  }

  /** La réception n'annule que ses propres saisies du jour, si la direction l'autorise. */
  private assertCanVoid(actor: AuthUser, canVoidSameDay: boolean, authorId: string) {
    if (actor.role === 'OWNER') return;
    if (!canVoidSameDay) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Annulation réservée à la direction.',
      });
    }
    if (authorId !== actor.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Vous ne pouvez annuler que vos propres saisies du jour.',
      });
    }
  }

  // --- Moyens de paiement ------------------------------------------------------------------

  async methods(): Promise<PaymentMethodDto[]> {
    return this.prisma.paymentMethod.findMany({
      orderBy: [{ position: 'asc' }, { label: 'asc' }],
      select: { id: true, label: true, type: true, isActive: true, position: true },
    });
  }

  async createMethod(input: PaymentMethodInput): Promise<PaymentMethodDto> {
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.paymentMethod.create({
        data: { ...input, code: `${input.type.toLowerCase()}-${randomUUID().slice(0, 8)}` },
      });
      await this.audit.log(
        {
          action: 'payment-method.created',
          entityType: 'PaymentMethod',
          entityId: row.id,
          after: input,
        },
        tx,
      );
      return {
        id: row.id,
        label: row.label,
        type: row.type,
        isActive: row.isActive,
        position: row.position,
      };
    });
  }

  async updateMethod(id: string, input: PaymentMethodInput): Promise<PaymentMethodDto> {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.paymentMethod.findUnique({ where: { id } });
      if (!before) throw notFound('Moyen de paiement');
      const row = await tx.paymentMethod.update({ where: { id }, data: input });
      await this.audit.log(
        {
          action: 'payment-method.updated',
          entityType: 'PaymentMethod',
          entityId: id,
          before: { label: before.label, type: before.type, isActive: before.isActive },
          after: input,
        },
        tx,
      );
      return {
        id: row.id,
        label: row.label,
        type: row.type,
        isActive: row.isActive,
        position: row.position,
      };
    });
  }

  private async activeMethod(tx: Tx, id: string, field: string) {
    const method = await tx.paymentMethod.findUnique({ where: { id } });
    if (!method?.isActive) throw fieldError(field, 'Ce moyen de paiement n’est pas disponible.');
    return method;
  }

  // --- Journée de caisse -------------------------------------------------------------------

  async day(date: string | undefined, actor: AuthUser): Promise<CashDayDto> {
    const { timeZone, today } = await this.clock();
    const target = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
    const { start, end } = salonDayBounds(target, timeZone);
    const [payments, sales, closure] = await Promise.all([
      this.prisma.payment.findMany({
        where: { paidAt: { gte: start, lt: end } },
        include: PAYMENT_INCLUDE,
        orderBy: { paidAt: 'desc' },
        take: 500,
      }),
      this.prisma.sale.findMany({
        where: { createdAt: { gte: start, lt: end } },
        include: SALE_INCLUDE,
        orderBy: { createdAt: 'desc' },
        take: 300,
      }),
      this.prisma.cashClosure.findUnique({
        where: { businessDate: calendarDate(target) },
        include: { closedBy: { select: { displayName: true } } },
      }),
    ]);
    // La réception voit les montants de la clôture du jour même, la direction tout l'historique.
    const detailed = actor.role === 'OWNER' || target === today;
    return {
      date: target,
      today,
      sales: sales.map(toSaleDto),
      payments: payments.map(toPaymentDto),
      totals: totalsOf(payments),
      cashNet: expectedCashOf(0, cashMovements(payments)),
      closure: closure ? toClosureDto(target, closure, detailed) : null,
    };
  }

  // --- Clôture -----------------------------------------------------------------------------

  /**
   * Clôture une journée : les espèces comptées sont comparées à l'attendu (fond + espèces reçues
   * − espèces rendues). Ensuite la journée est figée : plus d'encaissement, de remboursement ni
   * d'annulation de paiement à cette date. La réception ne clôture que la journée en cours.
   */
  async closeDay(input: CloseCashDayInput, actor: AuthUser): Promise<CashDayDto> {
    const { timeZone, today } = await this.clock();
    if (input.date > today) throw fieldError('date', 'Une journée à venir ne se clôture pas.');
    if (actor.role !== 'OWNER' && input.date !== today) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'La réception ne clôture que la journée en cours.',
      });
    }
    const { start, end } = salonDayBounds(input.date, timeZone);
    await this.prisma.$transaction(async (tx) => {
      await this.lockDay(tx, input.date);
      const existing = await tx.cashClosure.findUnique({
        where: { businessDate: calendarDate(input.date) },
      });
      if (existing) throw conflict('ALREADY_CLOSED', 'Cette journée est déjà clôturée.');

      const payments = await tx.payment.findMany({
        where: { paidAt: { gte: start, lt: end } },
        include: PAYMENT_INCLUDE,
      });
      const expectedCash = expectedCashOf(input.openingFloat, cashMovements(payments));
      const difference = input.countedCash - expectedCash;
      if (difference !== 0 && !input.note) {
        throw fieldError(
          'note',
          `Écart de ${fcfa(difference)} : expliquez-le (erreur de rendu, dépense, oubli…).`,
        );
      }
      const summary = totalsOf(payments);
      const row = await tx.cashClosure.create({
        data: {
          businessDate: calendarDate(input.date),
          openingFloat: input.openingFloat,
          expectedCash,
          countedCash: input.countedCash,
          difference,
          summary: summary as unknown as Prisma.InputJsonValue,
          note: input.note,
          closedById: actor.id,
        },
      });
      await this.audit.log(
        {
          action: 'cash.closed',
          entityType: 'CashClosure',
          entityId: row.id,
          after: {
            date: input.date,
            openingFloat: input.openingFloat,
            expectedCash,
            countedCash: input.countedCash,
            difference,
            net: summary.net,
          },
          reason: input.note ?? undefined,
        },
        tx,
      );
    });
    return this.day(input.date, actor);
  }

  /**
   * Sérialise les opérations d'argent d'une journée (verrou transactionnel) et refuse toute
   * nouvelle saisie si elle est déjà clôturée.
   */
  private async assertDayOpen(tx: Tx, date: string) {
    await this.lockDay(tx, date);
    const closed = await tx.cashClosure.findUnique({
      where: { businessDate: calendarDate(date) },
      select: { id: true },
    });
    if (closed) {
      throw conflict(
        'DAY_CLOSED',
        'La caisse de cette journée est clôturée : plus aucune saisie n’est possible à cette date.',
      );
    }
  }

  private async lockDay(tx: Tx, date: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`caisse:${date}`}))`;
  }

  // --- Tickets -----------------------------------------------------------------------------

  async createSale(
    input: CreateSaleInput,
    actor: AuthUser,
    canDiscount: boolean,
  ): Promise<SaleDto> {
    if (input.discount > 0 && !canDiscount) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Remise non autorisée.' });
    }
    const { today, rules } = await this.clock();

    const id = await this.prisma.$transaction(async (tx) => {
      await this.assertDayOpen(tx, today);
      let customerId = input.customerId ?? null;
      const appointmentId = input.appointmentId ?? null;

      if (appointmentId) {
        const [appt] = await tx.$queryRaw<{ status: string; customerId: string }[]>`
          SELECT status, "customerId" FROM appointments WHERE id = ${appointmentId}::uuid FOR UPDATE`;
        if (!appt) throw notFound('Rendez-vous');
        if (NOT_BILLABLE.includes(appt.status)) {
          throw conflict('APPOINTMENT_NOT_BILLABLE', 'Ce rendez-vous ne peut pas être encaissé.');
        }
        const existing = await tx.sale.findUnique({ where: { appointmentId } });
        if (existing) {
          throw conflict(
            'ALREADY_CHECKED_OUT',
            `Ce rendez-vous a déjà un ticket (${existing.number}).`,
          );
        }
        customerId = appt.customerId;
      } else if (customerId && !(await tx.customer.findUnique({ where: { id: customerId } }))) {
        throw fieldError('customerId', 'Cliente introuvable.');
      }

      // Lignes : prix des prestations saisi (prix réellement facturé), prix des produits figé.
      const lines: Prisma.SaleItemCreateWithoutSaleInput[] = [];
      const stock = new Map<string, { name: string; needed: number }>();
      for (const [i, line] of input.items.entries()) {
        if (line.type === 'SERVICE') {
          const service = await tx.service.findUnique({ where: { id: line.serviceId } });
          if (!service) throw fieldError(`items.${i}.serviceId`, 'Prestation introuvable.');
          const variant = line.variantId
            ? await tx.serviceVariant.findFirst({
                where: { id: line.variantId, serviceId: service.id },
              })
            : null;
          if (line.variantId && !variant) {
            throw fieldError(`items.${i}.variantId`, 'Variante introuvable.');
          }
          lines.push({
            type: 'SERVICE',
            service: { connect: { id: service.id } },
            ...(variant ? { variant: { connect: { id: variant.id } } } : {}),
            label: variant ? `${service.name} – ${variant.name}` : service.name,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            total: line.unitPrice * line.quantity,
          });
        } else {
          const product = await tx.product.findUnique({ where: { id: line.productId } });
          if (!product?.isActive) throw fieldError(`items.${i}.productId`, 'Produit indisponible.');
          lines.push({
            type: 'PRODUCT',
            product: { connect: { id: product.id } },
            label: product.name,
            quantity: line.quantity,
            unitPrice: product.price,
            total: product.price * line.quantity,
          });
          if (product.trackStock) {
            const entry = stock.get(product.id) ?? { name: product.name, needed: 0 };
            entry.needed += line.quantity;
            stock.set(product.id, entry);
          }
        }
      }

      const subtotal = lines.reduce((sum, l) => sum + l.total, 0);
      if (input.discount > subtotal) throw fieldError('discount', 'La remise dépasse le total.');
      if (input.discount > 0 && actor.role !== 'OWNER') {
        const max = rules.maxDiscountPercent;
        const limit = max === null ? 0 : Math.floor((subtotal * max) / 100);
        if (input.discount > limit) {
          throw fieldError(
            'discount',
            max === null
              ? 'Les remises sont réservées à la direction.'
              : `Remise limitée à ${max} % (${fcfa(limit)}).`,
          );
        }
      }
      const total = subtotal - input.discount;

      // Stock verrouillé avant d'être décrémenté : deux ventes simultanées ne passent pas sous 0.
      const stockAfter = new Map<string, number>();
      for (const [productId, { name, needed }] of stock) {
        const [row] = await tx.$queryRaw<{ stockQuantity: number; reservedQuantity: number }[]>`
          SELECT "stockQuantity", "reservedQuantity" FROM products WHERE id = ${productId}::uuid FOR UPDATE`;
        // Les quantités réservées par des commandes confirmées ne se vendent pas au comptoir.
        const free = row ? row.stockQuantity - row.reservedQuantity : 0;
        if (!row || free < needed) {
          throw conflict(
            'INSUFFICIENT_STOCK',
            row && row.reservedQuantity > 0
              ? `Stock insuffisant pour ${name} : ${Math.max(free, 0)} disponible(s), ${row.reservedQuantity} réservé(s) pour des commandes.`
              : `Stock insuffisant pour ${name} : ${row?.stockQuantity ?? 0} en stock.`,
          );
        }
        stockAfter.set(productId, row.stockQuantity - needed);
      }

      const sale = await tx.sale.create({
        data: {
          number: await nextDocumentNumber(tx, 'VTE', Number(today.slice(0, 4))),
          customerId,
          appointmentId,
          status: 'FINALIZED',
          subtotal,
          discountTotal: input.discount,
          total,
          note: input.note,
          finalizedAt: new Date(),
          createdById: actor.id,
          items: { create: lines },
        },
      });

      for (const [productId, after] of stockAfter) {
        const needed = stock.get(productId)!.needed;
        await tx.stockMovement.create({
          data: {
            productId,
            type: 'SALE',
            quantity: -needed,
            stockAfter: after,
            saleId: sale.id,
            createdById: actor.id,
          },
        });
        await tx.product.update({ where: { id: productId }, data: { stockQuantity: after } });
      }

      // Les acomptes du rendez-vous (et leurs remboursements) rejoignent le ticket.
      if (appointmentId) {
        await tx.payment.updateMany({
          where: { appointmentId, saleId: null },
          data: { saleId: sale.id },
        });
      }
      const paid = await this.recompute(tx, sale.id);

      await this.audit.log(
        {
          action: 'sale.created',
          entityType: 'Sale',
          entityId: sale.id,
          after: {
            number: sale.number,
            appointmentId,
            subtotal,
            discount: input.discount,
            total,
            lines: lines.length,
          },
        },
        tx,
      );

      if (input.payment) {
        const remaining = total - paid;
        if (input.payment.amount > remaining) {
          throw fieldError(
            'payment.amount',
            remaining > 0
              ? `Le montant dépasse le reste à payer (${fcfa(remaining)}).`
              : 'Ce ticket est déjà réglé par les acomptes.',
          );
        }
        await this.activeMethod(tx, input.payment.methodId, 'payment.methodId');
        await this.insertPayment(tx, actor, {
          kind: 'PAYMENT',
          amount: input.payment.amount,
          methodId: input.payment.methodId,
          externalReference: input.payment.externalReference,
          saleId: sale.id,
          customerId,
        });
        await this.recompute(tx, sale.id);
      }
      return sale.id;
    });

    return toSaleDto(
      await this.prisma.sale.findUniqueOrThrow({ where: { id }, include: SALE_INCLUDE }),
    );
  }

  /** Annule un ticket sans argent retenu ; les produits reviennent en stock. */
  async voidSale(id: string, reason: string, actor: AuthUser): Promise<SaleDto> {
    const { timeZone, today, rules } = await this.clock();
    await this.prisma.$transaction(async (tx) => {
      const [sale] = await tx.$queryRaw<
        {
          status: string;
          amountPaid: number;
          number: string;
          appointmentId: string | null;
          total: number;
          createdById: string;
          createdAt: Date;
        }[]
      >`SELECT status, "amountPaid", number, "appointmentId", total, "createdById", "createdAt"
        FROM sales WHERE id = ${id}::uuid FOR UPDATE`;
      if (!sale) throw notFound('Ticket');
      if (sale.status === 'VOIDED') throw conflict('ALREADY_VOIDED', 'Ce ticket est déjà annulé.');
      this.assertCanVoid(actor, rules.canVoidSameDay, sale.createdById);
      if (actor.role !== 'OWNER' && salonClock(sale.createdAt, timeZone).date !== today) {
        throw new ForbiddenException({
          code: 'FORBIDDEN',
          message: 'Seule la direction peut annuler un ticket d’un jour passé.',
        });
      }
      if (sale.amountPaid > 0) {
        throw conflict(
          'SALE_HAS_PAYMENTS',
          `Ce ticket a ${fcfa(sale.amountPaid)} encaissés : remboursez-les ou annulez les paiements d’abord.`,
        );
      }

      const items = await tx.saleItem.findMany({
        where: { saleId: id, type: 'PRODUCT' },
        select: { productId: true, quantity: true },
      });
      const back = new Map<string, number>();
      for (const item of items) {
        if (item.productId)
          back.set(item.productId, (back.get(item.productId) ?? 0) + item.quantity);
      }
      for (const [productId, quantity] of back) {
        const [row] = await tx.$queryRaw<{ stockQuantity: number; trackStock: boolean }[]>`
          SELECT "stockQuantity", "trackStock" FROM products WHERE id = ${productId}::uuid FOR UPDATE`;
        if (!row?.trackStock) continue;
        const stockAfter = row.stockQuantity + quantity;
        await tx.stockMovement.create({
          data: {
            productId,
            type: 'RETURN',
            quantity,
            stockAfter,
            reason: `Annulation ${sale.number}`,
            saleId: id,
            createdById: actor.id,
          },
        });
        await tx.product.update({ where: { id: productId }, data: { stockQuantity: stockAfter } });
      }

      // Le rendez-vous est libéré pour un nouveau ticket ; le lien reste dans le journal.
      await tx.sale.update({
        where: { id },
        data: {
          status: 'VOIDED',
          voidedAt: new Date(),
          voidedById: actor.id,
          voidReason: reason,
          appointmentId: null,
        },
      });
      await this.audit.log(
        {
          action: 'sale.voided',
          entityType: 'Sale',
          entityId: id,
          before: { status: sale.status, appointmentId: sale.appointmentId, total: sale.total },
          after: { status: 'VOIDED' },
          reason,
        },
        tx,
      );
    });
    return toSaleDto(
      await this.prisma.sale.findUniqueOrThrow({ where: { id }, include: SALE_INCLUDE }),
    );
  }

  // --- Paiements ---------------------------------------------------------------------------

  async createPayment(input: CreatePaymentInput, actor: AuthUser): Promise<PaymentDto> {
    const { today } = await this.clock();
    const id = await this.prisma.$transaction(async (tx) => {
      await this.assertDayOpen(tx, today);
      await this.activeMethod(tx, input.methodId, 'methodId');

      if (input.kind === 'PAYMENT') {
        const saleId = input.saleId!;
        const [sale] = await tx.$queryRaw<
          {
            status: string;
            settlementStatus: string;
            total: number;
            amountPaid: number;
            customerId: string | null;
          }[]
        >`SELECT status, "settlementStatus", total, "amountPaid", "customerId"
          FROM sales WHERE id = ${saleId}::uuid FOR UPDATE`;
        if (!sale) throw notFound('Ticket');
        if (sale.status !== 'FINALIZED') throw conflict('SALE_VOIDED', 'Ce ticket est annulé.');
        if (isRefunded(sale.settlementStatus)) {
          throw conflict('SALE_REFUNDED', 'Ce ticket a été remboursé : créez un nouveau ticket.');
        }
        const remaining = sale.total - sale.amountPaid;
        if (remaining <= 0) throw conflict('ALREADY_PAID', 'Ce ticket est déjà réglé.');
        if (input.amount > remaining) {
          throw fieldError('amount', `Le montant dépasse le reste à payer (${fcfa(remaining)}).`);
        }
        const paymentId = await this.insertPayment(tx, actor, {
          kind: 'PAYMENT',
          amount: input.amount,
          methodId: input.methodId,
          externalReference: input.externalReference,
          saleId,
          customerId: sale.customerId,
        });
        await this.recompute(tx, saleId);
        return paymentId;
      }

      const appointmentId = input.appointmentId!;
      const [appt] = await tx.$queryRaw<{ status: string; customerId: string }[]>`
        SELECT status, "customerId" FROM appointments WHERE id = ${appointmentId}::uuid FOR UPDATE`;
      if (!appt) throw notFound('Rendez-vous');
      if (NO_DEPOSIT.includes(appt.status)) {
        throw conflict(
          'APPOINTMENT_CLOSED',
          'Un acompte ne peut plus être enregistré pour ce rendez-vous.',
        );
      }
      const sale = await tx.sale.findUnique({ where: { appointmentId } });
      if (sale) {
        throw conflict(
          'HAS_SALE',
          `Ce rendez-vous a déjà un ticket (${sale.number}) : encaissez sur le ticket.`,
        );
      }
      return this.insertPayment(tx, actor, {
        kind: 'DEPOSIT',
        amount: input.amount,
        methodId: input.methodId,
        externalReference: input.externalReference,
        appointmentId,
        customerId: appt.customerId,
      });
    });
    return this.payment(id);
  }

  /**
   * Annule un paiement saisi par erreur, le jour même uniquement. Pour un jour passé, l'argent
   * déjà compté se rend par un remboursement.
   */
  async voidPayment(
    id: string,
    reason: string,
    actor: AuthUser,
    canRefund: boolean,
  ): Promise<PaymentDto> {
    const { timeZone, today, rules } = await this.clock();
    await this.prisma.$transaction(async (tx) => {
      const [row] = await tx.$queryRaw<
        {
          status: string;
          kind: string;
          paidAt: Date;
          saleId: string | null;
          orderId: string | null;
          amount: number;
          receivedById: string;
        }[]
      >`SELECT status, kind, "paidAt", "saleId", "orderId", amount, "receivedById"
        FROM payments WHERE id = ${id}::uuid FOR UPDATE`;
      if (!row) throw notFound('Paiement');
      if (row.status !== 'VALID') throw conflict('ALREADY_VOIDED', 'Ce paiement est déjà annulé.');
      this.assertCanVoid(actor, rules.canVoidSameDay, row.receivedById);
      if (row.kind === 'REFUND' && !canRefund) {
        throw new ForbiddenException({
          code: 'FORBIDDEN',
          message: 'Action réservée à la direction.',
        });
      }
      if (salonClock(row.paidAt, timeZone).date !== today) {
        throw conflict(
          'PAST_DAY',
          'Seuls les paiements du jour peuvent être annulés. Pour un jour passé, faites un remboursement.',
        );
      }
      await this.assertDayOpen(tx, today);
      if (row.kind !== 'REFUND') {
        const refunds = await tx.payment.count({ where: { refundOfId: id, status: 'VALID' } });
        if (refunds > 0) {
          throw conflict(
            'HAS_REFUNDS',
            'Ce paiement a été remboursé : annulez d’abord le remboursement.',
          );
        }
      }
      await tx.payment.update({
        where: { id },
        data: { status: 'VOIDED', voidedAt: new Date(), voidedById: actor.id, voidReason: reason },
      });
      if (row.saleId) await this.recompute(tx, row.saleId);
      if (row.orderId) await this.recomputeOrder(tx, row.orderId);
      await this.audit.log(
        {
          action: 'payment.voided',
          entityType: 'Payment',
          entityId: id,
          before: { status: 'VALID', kind: row.kind, amount: row.amount },
          after: { status: 'VOIDED' },
          reason,
        },
        tx,
      );
    });
    return this.payment(id);
  }

  /** Rend tout ou partie d'un encaissement ou d'un acompte (direction). */
  async refund(id: string, input: RefundInput, actor: AuthUser): Promise<PaymentDto> {
    const { today } = await this.clock();
    const refundId = await this.prisma.$transaction(async (tx) => {
      await this.assertDayOpen(tx, today);
      const [original] = await tx.$queryRaw<
        {
          status: string;
          kind: string;
          amount: number;
          saleId: string | null;
          orderId: string | null;
          appointmentId: string | null;
          customerId: string | null;
        }[]
      >`SELECT status, kind, amount, "saleId", "orderId", "appointmentId", "customerId"
        FROM payments WHERE id = ${id}::uuid FOR UPDATE`;
      if (!original) throw notFound('Paiement');
      if (original.status !== 'VALID' || original.kind === 'REFUND') {
        throw conflict('NOT_REFUNDABLE', 'Ce paiement ne peut pas être remboursé.');
      }
      const already = await tx.payment.aggregate({
        where: { refundOfId: id, status: 'VALID' },
        _sum: { amount: true },
      });
      const refundable = original.amount - (already._sum.amount ?? 0);
      if (input.amount > refundable) {
        const message = `Le remboursement dépasse ce qui reste remboursable (${fcfa(refundable)}).`;
        throw new UnprocessableEntityException({
          code: 'REFUND_EXCEEDS_PAID',
          message,
          details: [{ path: 'amount', message }],
        });
      }
      await this.activeMethod(tx, input.methodId, 'methodId');
      const created = await this.insertPayment(tx, actor, {
        kind: 'REFUND',
        amount: input.amount,
        methodId: input.methodId,
        refundOfId: id,
        saleId: original.saleId,
        orderId: original.orderId,
        appointmentId: original.appointmentId,
        customerId: original.customerId,
        note: input.reason,
      });
      if (original.saleId) await this.recompute(tx, original.saleId);
      if (original.orderId) await this.recomputeOrder(tx, original.orderId);
      return created;
    });
    return this.payment(refundId);
  }

  /**
   * Encaissement sur une commande du site : confirmée, prête ou déjà remise (paiement à la
   * livraison). Jamais au-delà du reste à payer ; l'argent compte dans la caisse du jour.
   */
  async payOrder(orderId: string, input: OrderPaymentInput, actor: AuthUser): Promise<PaymentDto> {
    const { today } = await this.clock();
    const id = await this.prisma.$transaction(async (tx) => {
      await this.assertDayOpen(tx, today);
      const [order] = await tx.$queryRaw<
        { status: string; total: number; amountPaid: number; customerId: string }[]
      >`SELECT status, total, "amountPaid", "customerId" FROM orders
        WHERE id = ${orderId}::uuid FOR UPDATE`;
      if (!order) throw notFound('Commande');
      if (order.status === 'PENDING') {
        throw conflict('ORDER_NOT_CONFIRMED', 'Confirmez la commande avant d’encaisser.');
      }
      if (order.status === 'CANCELLED') throw conflict('ORDER_CANCELLED', 'Commande annulée.');
      const remaining = order.total - order.amountPaid;
      if (remaining <= 0) throw conflict('ALREADY_PAID', 'Cette commande est déjà réglée.');
      if (input.amount > remaining) {
        throw fieldError('amount', `Le montant dépasse le reste à payer (${fcfa(remaining)}).`);
      }
      await this.activeMethod(tx, input.methodId, 'methodId');
      const paymentId = await this.insertPayment(tx, actor, {
        kind: 'PAYMENT',
        amount: input.amount,
        methodId: input.methodId,
        externalReference: input.externalReference,
        orderId,
        customerId: order.customerId,
      });
      await this.recomputeOrder(tx, orderId);
      return paymentId;
    });
    return this.payment(id);
  }

  /** Recalcule le net encaissé et le statut de règlement d'une commande. */
  private async recomputeOrder(tx: Tx, orderId: string): Promise<void> {
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { total: true },
    });
    const rows = await tx.payment.findMany({
      where: { orderId, status: 'VALID' },
      select: { kind: true, amount: true },
    });
    let received = 0;
    let refunded = 0;
    for (const r of rows) {
      if (r.kind === 'REFUND') refunded += r.amount;
      else received += r.amount;
    }
    await tx.order.update({
      where: { id: orderId },
      data: {
        amountPaid: received - refunded,
        settlementStatus: settlementOf(order.total, received, refunded),
      },
    });
  }

  private async payment(id: string): Promise<PaymentDto> {
    return toPaymentDto(
      await this.prisma.payment.findUniqueOrThrow({ where: { id }, include: PAYMENT_INCLUDE }),
    );
  }

  private async insertPayment(
    tx: Tx,
    actor: AuthUser,
    data: {
      kind: 'PAYMENT' | 'DEPOSIT' | 'REFUND';
      amount: number;
      methodId: string;
      externalReference?: string | null;
      saleId?: string | null;
      orderId?: string | null;
      appointmentId?: string | null;
      customerId?: string | null;
      refundOfId?: string;
      note?: string;
    },
  ): Promise<string> {
    const { today } = await this.clock();
    await this.assertDayOpen(tx, today);
    const row = await tx.payment.create({
      data: {
        ...data,
        number: await nextDocumentNumber(tx, 'PAY', Number(today.slice(0, 4))),
        paidAt: new Date(),
        receivedById: actor.id,
      },
    });
    await this.audit.log(
      {
        action: data.kind === 'REFUND' ? 'payment.refunded' : 'payment.created',
        entityType: 'Payment',
        entityId: row.id,
        after: {
          number: row.number,
          kind: data.kind,
          amount: data.amount,
          methodId: data.methodId,
          saleId: data.saleId ?? null,
          orderId: data.orderId ?? null,
          appointmentId: data.appointmentId ?? null,
          refundOfId: data.refundOfId ?? null,
        },
        reason: data.note,
      },
      tx,
    );
    return row.id;
  }

  /** Recalcule le net encaissé et le statut de règlement d'un ticket ; renvoie le net. */
  private async recompute(tx: Tx, saleId: string): Promise<number> {
    const sale = await tx.sale.findUniqueOrThrow({
      where: { id: saleId },
      select: { total: true },
    });
    const rows = await tx.payment.findMany({
      where: { saleId, status: 'VALID' },
      select: { kind: true, amount: true },
    });
    let received = 0;
    let refunded = 0;
    for (const r of rows) {
      if (r.kind === 'REFUND') refunded += r.amount;
      else received += r.amount;
    }
    await tx.sale.update({
      where: { id: saleId },
      data: {
        amountPaid: received - refunded,
        settlementStatus: settlementOf(sale.total, received, refunded),
      },
    });
    return received - refunded;
  }
}
