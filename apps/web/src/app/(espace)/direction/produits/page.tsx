import type { Metadata } from 'next';
import { ProductsView } from '../../_produits/products-view';

export const metadata: Metadata = { title: 'Produits et stock' };

export default function DirectionProductsPage() {
  return (
    <ProductsView
      title="Produits et stock"
      intro="Le catalogue vendu au salon et sur le site : prix, stock et visibilité. Un produit épuisé reste visible sur le site mais ne peut plus être commandé."
    />
  );
}
