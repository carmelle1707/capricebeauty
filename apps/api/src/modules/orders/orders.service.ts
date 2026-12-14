import { ConflictException, Injectable } from '@nestjs/common';
import type { OrderRequestResultDto, OrderSummaryDto } from '@caprice/types';
import { type OrderRequestInput, salonClock } from '@caprice/validation';
import {
  fieldError,
  findOrCreateCustomerByPhone,
  nextDocumentNumber,
  whatsAppLink,
} from '../../common/public-intake.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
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

  /** Commandes reçues à traiter, les plus récentes d'abord. */
  async listPending(): Promise<OrderSummaryDto[]> {
    const rows = await this.prisma.order.findMany({
      where: { status: 'PENDING' },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, phoneE164: true } },
        items: { orderBy: { id: 'asc' } },
      },
      orderBy: { id: 'desc' },
      take: 200,
    });
    return rows.map((row) => ({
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
    }));
  }
}
