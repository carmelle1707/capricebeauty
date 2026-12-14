import type { Metadata } from 'next';
import { CustomersView } from '../../_clientes/customers-view';

export const metadata: Metadata = { title: 'Clientes' };

export default function DirectionCustomersPage() {
  return <CustomersView base="/direction/clientes" />;
}
