import type { Metadata } from 'next';
import { CatalogView } from '../../_prestations/catalog-view';

export const metadata: Metadata = { title: 'Prestations' };

export default function ReceptionServicesPage() {
  return (
    <CatalogView
      title="Prestations"
      intro="Les tarifs et durées en vigueur, tels que la direction les a saisis. Pour une modification, adressez-vous à la direction."
    />
  );
}
