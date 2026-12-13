import type { Metadata } from 'next';
import { ComingSoon } from '../_components/coming-soon';

export const metadata: Metadata = { title: 'Contact' };

export default function ContactPage() {
  return <ComingSoon title="Contact" />;
}
