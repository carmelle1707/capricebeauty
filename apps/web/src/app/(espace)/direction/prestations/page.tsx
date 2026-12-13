import type { Metadata } from 'next';
import { CatalogView } from '../../_prestations/catalog-view';

export const metadata: Metadata = { title: 'Prestations' };

export default function DirectionServicesPage() {
  return (
    <CatalogView
      title="Prestations"
      intro="Les familles et prestations affichées sur le site, avec leurs tarifs et leurs durées. Une prestation sans tarif n’affiche pas de prix : rien n’est inventé à sa place."
    />
  );
}
