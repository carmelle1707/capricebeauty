import { getPublicProducts } from '@/lib/public-products';
import { getPublicServices } from '@/lib/public-services';
import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink } from '@/lib/site';
import { BookingCta } from './_home/booking-cta';
import { Expertises } from './_home/expertises';
import { FeaturedServices } from './_home/featured-services';
import { GalleryPreview } from './_home/gallery-preview';
import { GoldThread } from './_home/gold-thread';
import { Hero } from './_home/hero';
import { PracticalInfo } from './_home/practical-info';
import { Reassurance } from './_home/reassurance';
import { SalonIntro } from './_home/salon-intro';
import { ScrollReveal } from './_home/scroll-reveal';
import { ShopPreview } from './_home/shop-preview';
import { VisitSteps } from './_home/visit-steps';

/**
 * Accueil (revue du 15 décembre 2026, docs/08 § 29) : Hero 3D, univers, prestations
 * incontournables, salon et étapes du rendez-vous, galerie, boutique, réassurance et infos
 * pratiques, réservation et contact.
 */
export default async function HomePage() {
  const [settings, services, products] = await Promise.all([
    getPublicSettings(),
    getPublicServices(),
    getPublicProducts(),
  ]);
  const booking = bookingLink(settings);
  return (
    <>
      <Hero booking={booking} />
      <ScrollReveal>
        <Expertises catalog={services} />
        <FeaturedServices catalog={services} settings={settings} />
        <SalonIntro />
        <VisitSteps />
        <GoldThread />
        <GalleryPreview />
        <ShopPreview catalog={products} />
        <Reassurance settings={settings} />
        <PracticalInfo settings={settings} />
        <GoldThread className="-mb-6 lg:-mb-10" />
        <div data-tone-end>
          <BookingCta booking={booking} phoneE164={settings?.phoneE164 ?? null} />
        </div>
      </ScrollReveal>
    </>
  );
}
