import type { Metadata } from 'next';
import { ComingSoon } from '../_components/coming-soon';

export const metadata: Metadata = { title: 'Le salon' };

export default function LeSalonPage() {
  return <ComingSoon title="Le salon" />;
}
