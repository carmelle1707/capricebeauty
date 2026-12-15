import type { PublicProductCategoryDto } from '@caprice/types';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';
import { IllustrationTag } from '@/components/illustration-tag';
import { IMAGES } from '@/content/images';
import { formatFcfa } from '@/lib/service-format';
import { ProductVignette } from '../produits/product-vignette';
import { Container, Eyebrow } from './section-title';

const AMBIANCE = IMAGES.productsAccessoires;
const MAX_PRODUCTS = 4;

/**
 * Aperçu de la boutique. Le salon reste un salon : la boutique est une section parmi d'autres,
 * pas une vitrine de cosmétiques.
 *
 * Les produits affichés sont ceux du catalogue saisi par le salon (vignette dessinée tant
 * qu'ils n'ont pas de photo). Catalogue vide : seule l'ambiance (visuel d'illustration, qui ne
 * représente aucun produit vendu) et l'annonce de la boutique.
 */
export function ShopPreview({ catalog }: { catalog: PublicProductCategoryDto[] | null }) {
  const products = (catalog ?? [])
    .flatMap((c) => c.products)
    .filter((p) => p.available)
    .slice(0, MAX_PRODUCTS);
  const hasProducts = products.length > 0;

  return (
    <section aria-labelledby="boutique-titre" className="pb-16 lg:pb-24">
      <Container>
        <div
          data-reveal
          className="grid overflow-hidden rounded-[18px] bg-cream-header lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div
            data-curtain
            className="relative aspect-[16/10] overflow-hidden sm:aspect-[21/9] lg:aspect-auto lg:min-h-[420px]"
          >
            <Image
              src={AMBIANCE.src}
              alt={AMBIANCE.alt}
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-center"
            />
            <IllustrationTag media={AMBIANCE} className="bottom-2.5 left-2.5" />
          </div>

          <div className="flex flex-col justify-center px-6 py-9 sm:px-10 lg:px-14 lg:py-12">
            <Eyebrow>La boutique</Eyebrow>
            <h2
              id="boutique-titre"
              className="mt-3 font-display text-[1.9rem] leading-tight font-medium text-ink lg:text-[2.4rem]"
            >
              Le soin continue chez vous
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-cocoa">
              {hasProducts
                ? 'Soins et accessoires choisis par le salon, à commander en ligne : nous finalisons votre commande avec vous sur WhatsApp.'
                : 'La boutique en ligne du salon ouvre bientôt. Vous pourrez y commander soins et accessoires, puis finaliser votre commande avec nous sur WhatsApp.'}
            </p>

            {hasProducts ? (
              <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                {products.map((p) => (
                  <li key={p.id}>
                    <Link href="/produits" className="group block">
                      <ProductVignette
                        name={p.name}
                        className="aspect-square rounded-[12px] transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <p className="mt-2.5 line-clamp-2 text-[14px] leading-snug font-medium text-ink">
                        {p.name}
                      </p>
                      <p className="mt-1 text-[14px] text-cocoa tabular-nums">
                        {formatFcfa(p.price)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}

            <Link
              href="/produits"
              className="group mt-7 inline-flex items-center gap-2 self-start border-b border-gold-line/60 pb-1 text-[15px] font-medium text-ink hover:border-ink"
            >
              {hasProducts ? 'Voir toute la boutique' : 'Découvrir la boutique'}
              <ArrowRightIcon className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
