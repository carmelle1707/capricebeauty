import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/brand/icons';
import { MEDIAS } from '@/content/medias';
import { Container } from './section-title';

/**
 * « Un salon pensé pour votre bien-être » (planche 04) : bandeau sable, photo de l'intérieur
 * à gauche, texte à droite. Textes de la planche ; aucun chiffre inventé.
 */
export function SalonIntro() {
  return (
    <section aria-labelledby="salon-titre" className="pb-14 lg:pb-20">
      <Container>
        <div
          data-reveal
          className="grid overflow-hidden rounded-[18px] bg-sand sm:grid-cols-[0.9fr_1.1fr] lg:grid-cols-[1fr_1.15fr]"
        >
          <div
            data-curtain
            className="relative aspect-[16/10] overflow-hidden sm:aspect-auto sm:min-h-[260px] lg:min-h-[300px]"
          >
            <Image
              src={MEDIAS.salonOnglerie.src}
              alt={MEDIAS.salonOnglerie.alt}
              fill
              sizes="(min-width: 640px) 45vw, 100vw"
              className="object-cover object-[50%_40%]"
            />
          </div>
          <div className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
            <h2
              id="salon-titre"
              className="font-display text-[1.9rem] leading-[1.08] font-medium text-ink lg:text-[2.5rem]"
            >
              Un salon pensé
              <br />
              pour votre bien-être.
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-cocoa lg:text-base">
              Un cadre moderne, chaleureux et décoré avec soin pour une expérience beauté unique.
            </p>
            <Link
              href="/le-salon"
              className="group mt-6 inline-flex items-center gap-2 self-start text-[15px] font-medium text-ink underline-offset-4 hover:underline"
            >
              Découvrir le salon
              <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
