import type { PublicSettingsDto } from '@caprice/types';
import Link from 'next/link';
import { Logotype } from '@/components/brand/logotype';
import { bookingLink, shortLocation } from '@/lib/site';
import { BookingButton } from './booking-button';
import { MobileMenu } from './mobile-menu';
import { SiteNav } from './site-nav';

/** En-tête de la variante 02, sur toutes les pages : il reste visible pendant le défilement. */
export function SiteHeader({ settings }: { settings: PublicSettingsDto | null }) {
  const booking = bookingLink(settings);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream-header">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-5 sm:h-20 sm:px-8 lg:h-24 lg:px-14">
        <Link href="/" aria-label="Caprice Beauty, accueil" className="shrink-0">
          <Logotype className="text-[21px] sm:text-[27px] xl:text-[31px]" />
        </Link>
        <SiteNav />
        <div className="hidden lg:block">
          <BookingButton {...booking} variant="gold" />
        </div>
        <MobileMenu booking={booking} location={shortLocation(settings)} />
      </div>
    </header>
  );
}
