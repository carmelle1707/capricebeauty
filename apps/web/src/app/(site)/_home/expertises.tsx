import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';
import { EXPERTISES } from '@/content/expertises';
import { Container, RuledTitle } from './section-title';

/**
 * « Nos expertises » : quatre cartes photo sur ordinateur et tablette (variante 02),
 * quatre vignettes rondes sur mobile (variante 03, choix du salon).
 */
export function Expertises() {
  return (
    <section aria-labelledby="expertises-titre" className="pt-6 pb-12 lg:pt-10 lg:pb-16">
      <Container>
        <div data-reveal>
          <RuledTitle id="expertises-titre">Nos expertises</RuledTitle>
        </div>

        {/* Mobile : vignettes rondes */}
        <ul className="mt-8 grid grid-cols-4 gap-3 sm:hidden">
          {EXPERTISES.map((e) => (
            <li key={e.slug} data-reveal>
              <Link href={`/prestations#${e.slug}`} className="group block text-center">
                <span className="relative mx-auto block aspect-square w-full max-w-[78px] overflow-hidden rounded-full bg-sand ring-1 ring-gold-line/40">
                  {e.image ? (
                    <Image
                      src={e.image.src}
                      alt=""
                      fill
                      sizes="78px"
                      className="object-cover object-[50%_30%]"
                    />
                  ) : null}
                </span>
                <span className="mt-2 block text-[13px] leading-tight text-ink">{e.shortName}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* Tablette et ordinateur : cartes photo */}
        <ul className="mt-12 hidden gap-4 sm:grid sm:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-5">
          {EXPERTISES.map((e) => (
            <li key={e.slug} data-reveal>
              <Link
                href={`/prestations#${e.slug}`}
                className="group relative block aspect-[1/1.02] overflow-hidden rounded-[14px] bg-sand"
              >
                {e.image ? (
                  <>
                    <Image
                      src={e.image.src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 22vw, 45vw"
                      className="object-cover object-[50%_25%] transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-linear-to-t from-ink/70 via-ink/10 via-45% to-transparent"
                    />
                  </>
                ) : (
                  <span className="absolute top-5 left-5 text-[10.5px] font-semibold tracking-[0.16em] text-cocoa uppercase">
                    Photo à venir
                  </span>
                )}
                <span
                  className={`absolute inset-x-0 bottom-0 flex items-center gap-3 p-5 font-display text-[1.6rem] leading-none lg:p-6 lg:text-[1.75rem] ${
                    e.image ? 'text-white' : 'text-ink'
                  }`}
                >
                  {e.name}
                  <ArrowRightIcon className="shrink-0 text-xl transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** Citation de la maquette, entre deux filets. */
export function Quote() {
  return (
    <section aria-label="Notre promesse" className="pb-14 lg:pb-20">
      <Container>
        <figure data-reveal className="flex items-center justify-center gap-3 sm:gap-8">
          <span aria-hidden="true" className="h-px w-6 shrink-0 bg-gold-line/70 sm:w-20 lg:w-24" />
          <blockquote className="text-center font-display text-[1.2rem] leading-snug text-cocoa italic sm:text-[1.4rem] lg:text-[1.9rem]">
            <p>
              Un moment pour vous.
              <br className="sm:hidden" /> Une beauté qui vous ressemble.
            </p>
          </blockquote>
          <span aria-hidden="true" className="h-px w-6 shrink-0 bg-gold-line/70 sm:w-20 lg:w-24" />
        </figure>
      </Container>
    </section>
  );
}
