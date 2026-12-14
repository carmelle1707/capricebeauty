import type { Metadata } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { SITE_INDEXABLE, SITE_URL } from '@/lib/deployment';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
  // Pas de préchargement : ses deux fichiers (romain et italique, ~76 Ko) passeraient avant
  // la photo du Hero. La police des titres arrive juste après, avec un repli aux mêmes
  // métriques calculé par next/font, donc sans décalage de mise en page.
  preload: false,
});

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Caprice Beauty', template: '%s · Caprice Beauty' },
  description: 'Salon de beauté Caprice Beauty.',
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  // Fermé aux moteurs de recherche tant que SITE_INDEXABLE=true n'est pas posé à la mise en ligne.
  ...(SITE_INDEXABLE ? {} : { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className={`${cormorant.variable} ${manrope.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
