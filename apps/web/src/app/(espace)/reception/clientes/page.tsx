import type { Metadata } from 'next';
import { CustomersView } from '../../_clientes/customers-view';

export const metadata: Metadata = { title: 'Clientes' };

export default function ReceptionCustomersPage() {
  return <CustomersView base="/reception/clientes" />;
}
