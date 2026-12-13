import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink } from '@/lib/site';
import { BookingCta } from './_home/booking-cta';
import { Expertises, Quote } from './_home/expertises';
import { GalleryPreview } from './_home/gallery-preview';
import { Hero } from './_home/hero';
import { Reassurance } from './_home/reassurance';
import { SalonIntro } from './_home/salon-intro';
import { ScrollReveal } from './_home/scroll-reveal';

/** Accueil, dans l'ordre des maquettes (docs/08, section 5). */
export default async function HomePage() {
  const settings = await getPublicSettings();
  const booking = bookingLink(settings);
  return (
    <>
      <Hero booking={booking} />
      <ScrollReveal>
        <Expertises />
        <Quote />
        <Reassurance />
        <GalleryPreview />
        <SalonIntro salonName={settings?.salonName ?? 'Caprice Beauty'} />
        <BookingCta booking={booking} />
      </ScrollReveal>
    </>
  );
}
