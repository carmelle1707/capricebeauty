import type { Metadata } from 'next';
import { CashView } from '../../_caisse/cash-view';

export const metadata: Metadata = { title: 'Caisse' };

export default function DirectionCashPage() {
  return <CashView role="OWNER" />;
}
