import type { Metadata } from 'next';
import { EXPERTISES } from '@/content/expertises';
import { getPublicServices } from '@/lib/public-services';
import { getPublicSettings } from '@/lib/public-settings';
import { bookingLinkFor } from '@/lib/site';
import { Container } from '../_home/section-title';
import { type FamilyView, ServicesExplorer } from './services-explorer';

export const metadata: Metadata = {
  title: 'Prestations',
  description: 'Tresses afro, perruques, onglerie et coiffure enfants : les prestations du salon.',
};

/** Page Prestations (planche 04) : filtres par famille, cartes, puis détail des tarifs. */
export default async function PrestationsPage() {
  const [settings, catalog] = await Promise.all([getPublicSettings(), getPublicServices()]);

  // Si l'API ne répond pas, les familles des maquettes restent présentées, sans tarif.
  const source =
    catalog ??
    EXPERTISES.map((e) => ({
      id: e.slug,
      name: e.name,
      slug: e.slug,
      description: null,
      services: [],
    }));

  const families: FamilyView[] = source.map((category) => {
    const expertise = EXPERTISES.find((e) => e.slug === category.slug);
    return {
      ...category,
      shortName: expertise?.shortName ?? category.name,
      image: expertise?.cover ?? expertise?.image ?? null,
      booking: bookingLinkFor(settings, category.name),
      services: category.services.map((service) => ({
        ...service,
        booking: bookingLinkFor(settings, `${service.name} (${category.name})`),
      })),
    };
  });

  return (
    <Container className="pt-12 pb-20 lg:pt-16 lg:pb-28">
      <header className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-medium text-ink lg:text-[3.4rem]">
          Nos prestations
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-cocoa lg:text-base">
          Des services adaptés à vos envies, réalisés avec soin et professionnalisme.
        </p>
      </header>
      <ServicesExplorer families={families} />
    </Container>
  );
}
