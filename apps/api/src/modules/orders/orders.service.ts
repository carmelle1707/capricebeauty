import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { OrderRequestResultDto, OrderSummaryDto } from '@caprice/types';
import { type OrderRequestInput, salonClock } from '@caprice/validation';
import {
  fieldError,
  findOrCreateCustomerByPhone,
  nextDocumentNumber,
  whatsAppLink,
} from '../../common/public-intake.js';
import type { AuthUser } from '../../common/auth-user.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { PAYMENT_INCLUDE, toPaymentDto } from '../cash/cash-dto.js';
import { isAvailable } from '../products/products.service.js';

/** « 7 000 FCFA » avec des espaces ordinaires (lisibles partout, WhatsApp compris). */
const fcfa = (amount: number) =>
  `${new Intl.NumberFormat('fr-FR').format(amount).replace(/\s/g, ' ')} FCFA`;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Enregistre une commande du site : prix relus dans le catalogue (jamais ceux du navigateur),
   * disponibilité vérifiée, commande au statut « reçue », puis lien WhatsApp vers le salon avec
   * le récapitulatif. Le stock n'est réservé qu'à la confirmation par le salon.
   */
  async create(input: OrderRequestInput): Promise<OrderRequestResultDto> {
    const settings = await this.prisma.salonSettings.findUnique({ where: { id: 1 } });
    const delivery = input.fulfillmentMethod === 'DELIVERY';
    if (delivery && !settings?.deliveryEnabled) {
      throw fieldError('fulfillmentMethod', 'La livraison n’est pas proposée : retrait au salon.');
    }

    const ids = input.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: ids },
        isActive: true,
        isPublic: true,
        category: { isActive: true, isPublic: true },
      },
    });
    if (products.length !== ids.length) {
      throw new ConflictException({
        code: 'PRODUCT_UNAVAILABLE',
        message: 'Un produit de votre panier n’est plus proposé. Actualisez la page.',
      });
    }
    const byId = new Map(products.map((p) => [p.id, p]));
    const lines = input.items.map((item) => {
      const product = byId.get(item.productId)!;
      return { product, quantity: item.quantity, total: product.price * item.quantity };
    });

    // Le stock exact n'est jamais révélé : seulement les produits concernés.
    const short = lines.filter(
      (l) =>
        !isAvailable(l.product) ||
        (l.product.trackStock && l.product.stockQuantity - l.product.reservedQuantity < l.quantity),
    );
    if (short.length > 0) {
      throw new ConflictException({
        code: 'OUT_OF_STOCK',
        message: `Quantité indisponible pour : ${short.map((l) => l.product.name).join(', ')}. Réduisez la quantité ou contactez le salon.`,
      });
    }

    const subtotal = lines.reduce((sum, l) => sum + l.total, 0);
    const deliveryFee = delivery ? (settings?.defaultDeliveryFee ?? 0) : 0;
    const timeZone = settings?.timezone ?? 'Africa/Abidjan';
    const year = Number(salonClock(new Date(), timeZone).date.slice(0, 4));

    const order = await this.prisma.$transaction(async (tx) => {
      const customerId = await findOrCreateCustomerByPhone(tx, input);
      const number = await nextDocumentNumber(tx, 'CMD', year);
      const created = await tx.order.create({
        data: {
          number,
          customerId,
          channel: 'WEBSITE',
          status: 'PENDING',
          fulfillmentMethod: input.fulfillmentMethod,
          deliveryAddress: delivery ? input.deliveryAddress : null,
          customerNote: input.note,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          items: {
            create: lines.map((l) => ({
              productId: l.product.id,
              productNameSnapshot: l.product.name,
              unitPrice: l.product.price,
              quantity: l.quantity,
              total: l.total,
            })),
          },
        },
      });

      await tx.notification.create({
        data: {
          recipientRole: 'RECEPTIONIST',
          type: 'ORDER_REQUESTED',
          title: `Nouvelle commande ${number}`,
          body: `${input.firstName} · ${fcfa(subtotal)}`,
          data: { orderId: created.id },
        },
      });

      await this.audit.log(
        {
          action: 'order.requested',
          entityType: 'Order',
          entityId: created.id,
          after: {
            number,
            status: 'PENDING',
            channel: 'WEBSITE',
            subtotal,
            deliveryFee,
            items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
          },
          actor: null,
        },
        tx,
      );
      return created;
    });

    let whatsappUrl: string | null = null;
    if (settings?.whatsappE164) {
      const deliveryLine = delivery
        ? `Livraison : ${input.deliveryAddress}${
            settings.defaultDeliveryFee === null
              ? ' (frais à convenir)'
              : ` (frais ${fcfa(settings.defaultDeliveryFee)})`
          }`
        : 'Retrait au salon';
      const body = [
        `Bonjour ${settings.salonName}, je viens de passer une commande sur le site.`,
        `Référence : ${order.number}`,
        ...lines.map((l) => `- ${l.quantity} × ${l.product.name} : ${fcfa(l.total)}`),
        `Total articles : ${fcfa(subtotal)}`,
        deliveryLine,
        `Nom : ${[input.firstName, input.lastName].filter(Boolean).join(' ')}`,
      ].join('\n');
      whatsappUrl = whatsAppLink(settings.whatsappE164, body);

      await this.prisma.whatsAppMessageLog.create({
        data: {
          purpose: 'ORDER_REQUEST',
          toE164: settings.whatsappE164,
          body,
          link: whatsappUrl,
          customerId: order.customerId,
          orderId: order.id,
        },
      });
    }

    return { reference: order.number, subtotal, whatsappUrl };
  }

  // --- Suivi par le salon ------------------------------------------------------------------

  /**
   * Commandes à traiter (à confirmer, confirmées, prêtes, ou remises mais pas encore réglées),
   * ou historique des 60 derniers jours (remises et annulées).
   */
  async list(scope: 'open' | 'done'): Promise<OrderSummaryDto[]> {
    const where: Prisma.OrderWhereInput =
      scope === 'open'
        ? {
            OR: [
              { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] } },
              { status: 'COMPLETED', settlementStatus: { in: ['UNPAID', 'PARTIALLY_PAID'] } },
            ],
          }
        : {
            status: { in: ['COMPLETED', 'CANCELLED'] },
            updatedAt: { gte: new Date(Date.now() - 60 * 24 * 3600 * 1000) },
          };
    const rows = await this.prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { id: 'desc' },
      take: 200,
    });
    return rows.map(toOrderDto);
  }

  /** Confirmation : les produits suivis en stock sont réservés pour la cliente. */
  async confirm(id: string, actor: AuthUser): Promise<OrderSummaryDto> {
    await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      expectStatus(order.status, ['PENDING'], 'Seule une commande à confirmer peut l’être.');
      const items = await tx.orderItem.findMany({ where: { orderId: id } });
      const short: string[] = [];
      for (const { productId, quantity, name } of needs(items)) {
        const [p] = await tx.$queryRaw<
          { trackStock: boolean; stockQuantity: number; reservedQuantity: number }[]
        >`SELECT "trackStock", "stockQuantity", "reservedQuantity" FROM products
          WHERE id = ${productId}::uuid FOR UPDATE`;
        if (!p?.trackStock) continue;
        const free = p.stockQuantity - p.reservedQuantity;
        if (free < quantity) {
          short.push(`${name} (${Math.max(free, 0)} disponible(s) pour ${quantity})`);
          continue;
        }
        await tx.product.update({
          where: { id: productId },
          data: { reservedQuantity: { increment: quantity } },
        });
      }
      if (short.length > 0) {
        throw new ConflictException({
          code: 'INSUFFICIENT_STOCK',
          message: `Stock insuffisant : ${short.join(', ')}. Faites une entrée de stock ou contactez la cliente.`,
        });
      }
      await this.transition(tx, id, 'PENDING', 'CONFIRMED', actor, 'order.confirmed', {
        confirmedAt: new Date(),
      });
    });
    return this.one(id);
  }

  /** Commande préparée : prête au retrait ou à partir en livraison. */
  async ready(id: string, actor: AuthUser): Promise<OrderSummaryDto> {
    await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      expectStatus(order.status, ['CONFIRMED'], 'Confirmez d’abord la commande.');
      await this.transition(tx, id, 'CONFIRMED', 'READY', actor, 'order.ready', {
        readyAt: new Date(),
      });
    });
    return this.one(id);
  }

  /** Remise à la cliente (ou livrée) : la réservation devient une sortie de stock. */
  async complete(id: string, actor: AuthUser): Promise<OrderSummaryDto> {
    await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      expectStatus(order.status, ['CONFIRMED', 'READY'], 'Confirmez d’abord la commande.');
      const items = await tx.orderItem.findMany({ where: { orderId: id } });
      for (const { productId, quantity, name } of needs(items)) {
        const [p] = await tx.$queryRaw<
          { trackStock: boolean; stockQuantity: number; reservedQuantity: number }[]
        >`SELECT "trackStock", "stockQuantity", "reservedQuantity" FROM products
          WHERE id = ${productId}::uuid FOR UPDATE`;
        if (!p?.trackStock) continue;
        if (p.stockQuantity < quantity) {
          throw new ConflictException({
            code: 'INSUFFICIENT_STOCK',
            message: `Stock insuffisant pour ${name} : ${p.stockQuantity} en stock. Corrigez le stock avant la remise.`,
          });
        }
        const after = p.stockQuantity - quantity;
        await tx.product.update({
          where: { id: productId },
          data: {
            stockQuantity: after,
            reservedQuantity: Math.max(p.reservedQuantity - quantity, 0),
          },
        });
        await tx.stockMovement.create({
          data: {
            productId,
            type: 'ORDER',
            quantity: -quantity,
            stockAfter: after,
            orderId: id,
            createdById: actor.id,
          },
        });
      }
      await this.transition(tx, id, order.status, 'COMPLETED', actor, 'order.completed', {
        completedAt: new Date(),
      });
    });
    return this.one(id);
  }

  /**
   * Annulation avec motif, avant la remise. La réservation de stock est libérée. Une commande
   * sur laquelle de l'argent a été reçu se rembourse d'abord.
   */
  async cancel(id: string, reason: string, actor: AuthUser): Promise<OrderSummaryDto> {
    await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      expectStatus(
        order.status,
        ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'],
        'Une commande remise ou déjà annulée ne s’annule plus.',
      );
      if (order.amountPaid > 0) {
        throw new ConflictException({
          code: 'ORDER_HAS_PAYMENTS',
          message: `${fcfa(order.amountPaid)} ont été reçus sur cette commande : remboursez-les (ou annulez l’encaissement du jour) avant d’annuler.`,
        });
      }
      if (order.status !== 'PENDING') {
        const items = await tx.orderItem.findMany({ where: { orderId: id } });
        for (const { productId, quantity } of needs(items)) {
          const [p] = await tx.$queryRaw<{ trackStock: boolean; reservedQuantity: number }[]>`
            SELECT "trackStock", "reservedQuantity" FROM products
            WHERE id = ${productId}::uuid FOR UPDATE`;
          if (!p?.trackStock) continue;
          await tx.product.update({
            where: { id: productId },
            data: { reservedQuantity: Math.max(p.reservedQuantity - quantity, 0) },
          });
        }
      }
      await this.transition(
        tx,
        id,
        order.status,
        'CANCELLED',
        actor,
        'order.cancelled',
        {
          cancelledAt: new Date(),
          cancellationReason: reason,
        },
        reason,
      );
    });
    return this.one(id);
  }

  private async transition(
    tx: Prisma.TransactionClient,
    id: string,
    from: string,
    to: 'CONFIRMED' | 'READY' | 'COMPLETED' | 'CANCELLED',
    actor: AuthUser,
    action: string,
    data: Prisma.OrderUpdateManyMutationInput,
    reason?: string,
  ) {
    await tx.order.update({ where: { id }, data: { ...data, status: to, handledById: actor.id } });
    await this.audit.log(
      {
        action,
        entityType: 'Order',
        entityId: id,
        before: { status: from },
        after: { status: to },
        reason,
      },
      tx,
    );
  }

  private async one(id: string): Promise<OrderSummaryDto> {
    return toOrderDto(
      await this.prisma.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE }),
    );
  }
}

const ORDER_INCLUDE = {
  customer: { select: { id: true, firstName: true, lastName: true, phoneE164: true } },
  items: { orderBy: { id: 'asc' } },
  payments: { include: PAYMENT_INCLUDE, orderBy: { paidAt: 'desc' } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

function toOrderDto(row: OrderRow): OrderSummaryDto {
  return {
    id: row.id,
    reference: row.number,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    customer: row.customer,
    items: row.items.map((i) => ({
      name: i.productNameSnapshot,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      total: i.total,
    })),
    subtotal: row.subtotal,
    deliveryFee: row.deliveryFee,
    total: row.total,
    fulfillmentMethod: row.fulfillmentMethod,
    deliveryAddress: row.deliveryAddress,
    note: row.customerNote,
    amountPaid: row.amountPaid,
    settlementStatus: row.settlementStatus,
    confirmedAt: iso(row.confirmedAt),
    readyAt: iso(row.readyAt),
    completedAt: iso(row.completedAt),
    cancelledAt: iso(row.cancelledAt),
    cancellationReason: row.cancellationReason,
    payments: row.payments.map(toPaymentDto),
  };
}

/** Quantités par produit (une commande peut citer deux fois le même produit). */
function needs(items: { productId: string; quantity: number; productNameSnapshot: string }[]) {
  const map = new Map<string, { productId: string; quantity: number; name: string }>();
  for (const i of items) {
    const entry = map.get(i.productId) ?? {
      productId: i.productId,
      quantity: 0,
      name: i.productNameSnapshot,
    };
    entry.quantity += i.quantity;
    map.set(i.productId, entry);
  }
  // Ordre stable des verrous : évite les interblocages entre deux traitements simultanés.
  return [...map.values()].sort((a, b) => a.productId.localeCompare(b.productId));
}

async function lockOrder(tx: Prisma.TransactionClient, id: string) {
  const [order] = await tx.$queryRaw<{ status: string; amountPaid: number }[]>`
    SELECT status, "amountPaid" FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
  if (!order) {
    throw new NotFoundException({ code: 'NOT_FOUND', message: 'Commande introuvable.' });
  }
  return order;
}

function expectStatus(status: string, allowed: string[], message: string) {
  if (!allowed.includes(status)) {
    throw new ConflictException({ code: 'INVALID_TRANSITION', message });
  }
}
