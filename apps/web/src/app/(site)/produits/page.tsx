import type { Metadata } from 'next';
import { ComingSoon } from '../_components/coming-soon';

export const metadata: Metadata = { title: 'Produits' };

export default function ProduitsPage() {
  return <ComingSoon title="Produits" />;
}
