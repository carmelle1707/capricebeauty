import type { Metadata } from 'next';
import Image from 'next/image';
import { IllustrationTag } from '@/components/illustration-tag';
import { IMAGES } from '@/content/images';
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

const BANNER = IMAGES.productsAccessoires;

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

      {/* Ambiance « accessoires » : visuel d'illustration, pas un produit vendu par le salon. */}
      <figure className="relative mx-auto mt-10 aspect-[16/9] max-w-5xl overflow-hidden rounded-[18px] bg-sand sm:aspect-[21/8] lg:mt-12">
        <Image
          src={BANNER.src}
          alt={BANNER.alt}
          fill
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="object-cover object-[50%_55%]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-tr from-ink/80 via-ink/30 via-45% to-transparent to-75%"
        />
        <figcaption className="absolute bottom-5 left-5 max-w-[18rem] text-cream sm:bottom-8 sm:left-8 sm:max-w-sm">
          <span className="block font-display text-[1.5rem] leading-tight sm:text-[2rem]">
            Soins &amp; accessoires
          </span>
          <span className="mt-1 block text-[13px] leading-snug text-cream/90 sm:text-[14px]">
            Les essentiels pour faire durer votre coiffure.
          </span>
        </figcaption>
        <IllustrationTag media={BANNER} />
      </figure>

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
