import type { Metadata } from 'next';
import { CashView } from '../../_caisse/cash-view';

export const metadata: Metadata = { title: 'Caisse' };

export default function ReceptionCashPage() {
  return <CashView role="RECEPTIONIST" />;
}
