import type { Metadata } from 'next';
import { OrdersView } from '../../_commandes/orders-view';

export const metadata: Metadata = { title: 'Commandes' };

export default function DirectionOrdersPage() {
  return <OrdersView />;
}
