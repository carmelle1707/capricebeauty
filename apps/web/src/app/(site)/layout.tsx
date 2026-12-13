import type { ReactNode } from 'react';
import { getPublicSettings } from '@/lib/public-settings';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import { TopBar } from './_components/top-bar';

/** Cadre commun des pages publiques : barre du haut, en-tête, contenu, pied de page. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const settings = await getPublicSettings();
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Aller au contenu
      </a>
      <TopBar settings={settings} />
      <SiteHeader settings={settings} />
      <main id="contenu" className="min-h-[60vh]">
        {children}
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
