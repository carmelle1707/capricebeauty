import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink } from '@/lib/site';
import { Hero } from './_home/hero';

/** Accueil : Hero (étape 2b). Les sections suivantes de la maquette arrivent à l'étape 2c. */
export default async function HomePage() {
  const settings = await getPublicSettings();
  return <Hero booking={bookingLink(settings)} />;
}
