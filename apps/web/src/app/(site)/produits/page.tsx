import type { Metadata } from 'next';
import { getPublicProducts } from '@/lib/public-products';
import { getPublicSettings } from '@/lib/public-settings';
import { bookingLink } from '@/lib/site';
import { BookingButton } from '../_components/booking-button';
import { Container } from '../_home/section-title';
import { ProductShop } from './product-shop';

export const metadata: Metadata = {
  title: 'Produits',
  description: 'Les produits de soin et accessoires vendus par le salon, à commander en ligne.',
};

/** Page Produits (planche 04) : catalogue saisi par le salon, panier et commande WhatsApp. */
export default async function ProduitsPage() {
  const [settings, catalog] = await Promise.all([getPublicSettings(), getPublicProducts()]);
  const contact = bookingLink(settings);

  return (
    <Container className="pt-12 pb-20 lg:pt-16 lg:pb-28">
      <header className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-medium text-ink lg:text-[3.4rem]">
          Nos produits
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-cocoa lg:text-base">
          Une sélection de produits de qualité pour prendre soin de vos cheveux et sublimer votre
          beauté.
        </p>
      </header>

      {catalog && catalog.length > 0 ? (
        <ProductShop
          categories={catalog}
          whatsapp={Boolean(settings?.whatsappE164)}
          delivery={{
            enabled: settings?.deliveryEnabled ?? false,
            fee: settings?.defaultDeliveryFee ?? null,
          }}
        />
      ) : (
        // Catalogue pas encore saisi (ou API indisponible) : aucun produit inventé.
        <div className="mx-auto mt-12 max-w-lg rounded-[14px] border border-line/80 bg-sand/50 px-6 py-8 text-center">
          <p className="font-display text-[1.5rem] text-ink">
            {catalog ? 'La boutique arrive bientôt' : 'La boutique est momentanément indisponible'}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
            Pour connaître les produits disponibles au salon, écrivez-nous : nous vous répondons
            rapidement.
          </p>
          <div className="mt-5">
            <BookingButton {...contact} variant="solid" label="Nous contacter" />
          </div>
        </div>
      )}
    </Container>
  );
}
