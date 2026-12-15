import type { PublicServiceCategoryDto } from '@caprice/types';
import Image from 'next/image';
import Link from 'next/link';
import { summarizeCategory } from '@/lib/service-format';
import { ArrowRightIcon } from '@/components/brand/icons';
import { IllustrationTag } from '@/components/illustration-tag';
import { EXPERTISES } from '@/content/expertises';
import { Container, RuledTitle } from './section-title';

/**
 * « Nos univers » : les quatre familles du salon en grandes tuiles portrait, chacune avec son
 * titre en italique et une barre « Découvrir » (présentation inspirée des univers de Beauty
 * Supply Cosmetics, aux couleurs du salon).
 *
 * Ordinateur : quatre colonnes. Mobile et tablette : une rangée qui défile au doigt, la tuile
 * suivante dépasse pour inviter à glisser.
 *
 * Sous le nom : le plus petit tarif chiffré de la famille dans le catalogue (« À partir
 * de… »), sinon « Tarif sur demande ». Jamais de prix inventé.
 */
export function Expertises({ catalog }: { catalog: PublicServiceCategoryDto[] | null }) {
  const priceOf = (slug: string) =>
    summarizeCategory(catalog?.find((c) => c.slug === slug)?.services ?? []).price ??
    'Tarif sur demande';
  return (
    <section aria-labelledby="univers-titre" className="pt-14 pb-12 lg:pt-20 lg:pb-16">
      <Container>
        <div data-reveal>
          <RuledTitle id="univers-titre">Nos univers</RuledTitle>
          <p className="mx-auto mt-4 max-w-md text-center text-[15px] leading-relaxed text-cocoa">
            Quatre savoir-faire, une même exigence du détail.
          </p>
        </div>
      </Container>

      <ul className="mx-auto mt-10 flex max-w-[1320px] snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 lg:mt-12 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-14 [&::-webkit-scrollbar]:hidden">
        {EXPERTISES.map((e) => (
          <li key={e.slug} data-reveal className="w-[72%] shrink-0 snap-start sm:w-[44%] lg:w-auto">
            <Link
              href={`/prestations#${e.slug}`}
              className="group relative flex aspect-[3/4.3] flex-col justify-end overflow-hidden rounded-[14px] bg-sand"
            >
              {e.image ? (
                <>
                  <Image
                    src={e.image.src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 24vw, (min-width: 640px) 44vw, 72vw"
                    className="object-cover object-[50%_25%] transition-transform duration-[900ms] ease-out-soft group-hover:scale-[1.05]"
                  />
                  <IllustrationTag media={e.image} />
                </>
              ) : null}
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-t from-ink/80 via-ink/15 via-45% to-transparent"
              />
              <span className="relative px-5 font-display text-[1.9rem] leading-none text-white italic lg:px-6 lg:text-[2.1rem]">
                {e.name}
              </span>
              <span className="relative px-5 pt-2 pb-4 text-[13px] text-white/85 lg:px-6">
                {priceOf(e.slug)}
              </span>
              <span className="relative flex items-center justify-between border-t border-white/25 px-5 py-3.5 text-[11px] font-semibold tracking-[0.22em] text-white/90 uppercase lg:px-6">
                Découvrir
                <ArrowRightIcon className="text-base transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
