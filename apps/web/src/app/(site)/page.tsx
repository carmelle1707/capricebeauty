import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink } from '@/lib/site';
import { BookingCta } from './_home/booking-cta';
import { Expertises } from './_home/expertises';
import { GalleryPreview } from './_home/gallery-preview';
import { Hero } from './_home/hero';
import { Reassurance } from './_home/reassurance';
import { SalonIntro } from './_home/salon-intro';
import { ScrollReveal } from './_home/scroll-reveal';

/**
 * Accueil, dans l'ordre de la planche 04 (docs/maquettes/04-planche-plateforme.jpg) : Hero,
 * réassurance, expertises, salon. La planche s'arrête là ; l'aperçu de la galerie et l'appel
 * à la réservation reprennent les maquettes précédentes.
 */
export default async function HomePage() {
  const settings = await getPublicSettings();
  const booking = bookingLink(settings);
  return (
    <>
      <Hero booking={booking} />
      <ScrollReveal>
        <Reassurance />
        <Expertises />
        <SalonIntro />
        <GalleryPreview />
        <BookingCta booking={booking} />
      </ScrollReveal>
    </>
  );
}
