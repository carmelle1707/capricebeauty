import type { Metadata } from 'next';
import { ProductsView } from '../../_produits/products-view';

export const metadata: Metadata = { title: 'Produits et stock' };

export default function ReceptionProductsPage() {
  return (
    <ProductsView
      title="Produits et stock"
      intro="Prix et stock à jour pour répondre aux clientes. Saisissez ici les entrées de stock, les pertes et les inventaires."
    />
  );
}
