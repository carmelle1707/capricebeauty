import type { PaymentDto } from './cash.js';

/** Produit tel que publié sur le site (prix en FCFA, stock réduit à « disponible »). */
export interface PublicProductDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  /** Faux si le stock suivi est épuisé : le produit reste visible mais ne s'ajoute pas. */
  available: boolean;
}

export interface PublicProductCategoryDto {
  id: string;
  name: string;
  slug: string;
  products: PublicProductDto[];
}

/** Produit dans l'espace de gestion. `costPrice` n'est transmis qu'à la direction. */
export interface ProductDto extends PublicProductDto {
  categoryId: string;
  costPrice: number | null;
  trackStock: boolean;
  stockQuantity: number;
  reservedQuantity: number;
  lowStockThreshold: number;
  isPublic: boolean;
  isActive: boolean;
  position: number;
  updatedAt: string;
}

export interface ProductCategoryDto {
  id: string;
  name: string;
  slug: string;
  position: number;
  isPublic: boolean;
  isActive: boolean;
  products: ProductDto[];
}

/** Réponse à une commande envoyée depuis le site. */
export interface OrderRequestResultDto {
  /** Référence lisible, ex. CMD-2026-00004. */
  reference: string;
  /** Total des articles recalculé par le serveur (hors livraison). */
  subtotal: number;
  /** Lien WhatsApp vers le salon avec le récapitulatif ; null si aucun numéro n'est configuré. */
  whatsappUrl: string | null;
}

/** Commande reçue telle que la réception la voit. */
export interface OrderSummaryDto {
  id: string;
  reference: string;
  createdAt: string;
  status: 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  customer: {
    id: string;
    firstName: string;
    lastName: string | null;
    phoneE164: string | null;
  };
  items: { name: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  fulfillmentMethod: 'PICKUP' | 'DELIVERY';
  deliveryAddress: string | null;
  note: string | null;
  /** Net encaissé sur la commande (paiements valides − remboursements). */
  amountPaid: number;
  settlementStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
  /** ISO, ou null tant que l'étape n'est pas franchie. */
  confirmedAt: string | null;
  readyAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  /** Encaissements, remboursements et annulations de la commande, du plus récent au plus ancien. */
  payments: PaymentDto[];
}

/** Libellés des statuts de commande, côté salon. */
export const ORDER_STATUS_LABELS: Record<OrderSummaryDto['status'], string> = {
  PENDING: 'À confirmer',
  CONFIRMED: 'Confirmée',
  PREPARING: 'En préparation',
  READY: 'Prête',
  COMPLETED: 'Remise',
  CANCELLED: 'Annulée',
};
