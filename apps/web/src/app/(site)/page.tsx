import { getPublicServices } from '@/lib/public-services';
import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink } from '@/lib/site';
import { BookingCta } from './_home/booking-cta';
import { Expertises } from './_home/expertises';
import { FeaturedServices } from './_home/featured-services';
import { GalleryPreview } from './_home/gallery-preview';
import { GoldThread } from './_home/gold-thread';
import { Hero } from './_home/hero';
import { Reassurance } from './_home/reassurance';
import { SalonIntro } from './_home/salon-intro';
import { ScrollReveal } from './_home/scroll-reveal';

/**
 * Accueil (revue du 15 décembre 2026, docs/08 § 29) : Hero 3D, univers, prestations
 * incontournables, salon, galerie, réassurance, réservation.
 */
export default async function HomePage() {
  const [settings, catalog] = await Promise.all([getPublicSettings(), getPublicServices()]);
  const booking = bookingLink(settings);
  return (
    <>
      <Hero booking={booking} />
      <ScrollReveal>
        <Expertises />
        <FeaturedServices catalog={catalog} settings={settings} />
        <SalonIntro />
        <GoldThread />
        <GalleryPreview />
        <Reassurance />
        <GoldThread className="-mb-6 lg:-mb-10" />
        <div data-tone-end>
          <BookingCta booking={booking} />
        </div>
      </ScrollReveal>
    </>
  );
}
