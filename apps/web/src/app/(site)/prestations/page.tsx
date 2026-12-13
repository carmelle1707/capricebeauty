import type { Metadata } from 'next';
import { ComingSoon } from '../_components/coming-soon';

export const metadata: Metadata = { title: 'Prestations' };

export default function PrestationsPage() {
  return <ComingSoon title="Prestations" />;
}
