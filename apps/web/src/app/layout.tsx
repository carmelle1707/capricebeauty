import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Caprice Beauty',
  description: 'Salon de beauté Caprice Beauty.',
  robots: { index: false, follow: false }, // retiré à la mise en production
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
