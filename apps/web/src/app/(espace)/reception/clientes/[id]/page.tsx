import type { Metadata } from 'next';
import { CustomerDetail } from '../../../_clientes/customer-detail';

export const metadata: Metadata = { title: 'Fiche cliente' };

/** Fiche privée, propre à chaque cliente : rendue à la demande, jamais pré-générée. */
export const instant = false;

export default async function ReceptionCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerDetail id={id} base="/reception/clientes" />;
}
