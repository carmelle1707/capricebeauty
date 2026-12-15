import type { Metadata } from 'next';
import { EXPERTISES } from '@/content/expertises';
import { GALLERY } from '@/content/gallery';
import { getPublicSettings } from '@/lib/public-settings';
import { bookingLinkFor } from '@/lib/site';
import { BookingButton } from '../_components/booking-button';
import { Container } from '../_home/section-title';
import { GalleryGrid } from './gallery-grid';

export const metadata: Metadata = {
  title: 'Galerie',
  description:
    'Des inspirations pour votre prochaine coiffure : tresses afro, perruques, onglerie, coiffures enfants.',
};

/** Galerie (planche 04) : titre, filtres par famille et grille de réalisations. */
export default async function GaleriePage() {
  const settings = await getPublicSettings();
  const families = EXPERTISES.map((e) => ({ slug: e.slug, label: e.shortName, name: e.name }));
  const photos = GALLERY.map((entry) => ({
    ...entry,
    familyName: EXPERTISES.find((e) => e.slug === entry.family)?.name ?? '',
  }));
  const booking = bookingLinkFor(settings, 'une coiffure vue dans la galerie');

  return (
    <Container className="pt-12 pb-20 lg:pt-16 lg:pb-28">
      <header className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-medium text-ink lg:text-[3.4rem]">
          Galerie beauté
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-cocoa lg:text-base">
          Des inspirations pour votre prochaine coiffure, à nous montrer lors de votre rendez-vous.
        </p>
        {photos.some((p) => p.media.illustration) ? (
          <p className="mt-2 text-[12.5px] text-muted">
            Visuels d’illustration, en attendant les photos des réalisations du salon.
          </p>
        ) : null}
      </header>

      <GalleryGrid photos={photos} families={families} />

      <aside className="mx-auto mt-14 flex max-w-5xl flex-col items-center gap-5 border-t border-line pt-10 text-center lg:mt-20">
        <p className="font-display text-[1.6rem] leading-snug text-ink lg:text-[2rem]">
          Une coiffure vous plaît ?
        </p>
        <p className="-mt-2 max-w-md text-[15px] leading-relaxed text-cocoa">
          Envoyez-nous la photo sur WhatsApp pour en parler avec le salon.
        </p>
        <BookingButton {...booking} variant="solid" label="En parler sur WhatsApp" />
      </aside>
    </Container>
  );
}
