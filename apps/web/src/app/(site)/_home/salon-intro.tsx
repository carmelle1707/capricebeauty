import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon, CheckBoxIcon } from '@/components/brand/icons';
import { MEDIAS } from '@/content/medias';
import { pillClasses } from '../_components/booking-button';
import { Container, Eyebrow } from './section-title';

/**
 * Présentation du salon (texte de la page « Le salon » de la planche). Les chiffres de la
 * maquette (« 1000+ clientes satisfaites »…) ne sont pas affichés tant que le salon ne les a
 * pas fournis.
 */
const POINTS = [
  'Une équipe passionnée',
  'Un cadre soigné et confortable',
  'Des prestations de qualité',
];

export function SalonIntro({ salonName }: { salonName: string }) {
  return (
    <section aria-labelledby="salon-titre" className="bg-cream-header py-16 lg:py-24">
      <Container className="grid items-center gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div data-reveal>
          <Eyebrow>À propos</Eyebrow>
          <h2
            id="salon-titre"
            className="mt-3 font-display text-[2.1rem] leading-tight font-medium text-ink lg:text-[2.75rem]"
          >
            {salonName}
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-cocoa lg:text-base">
            Bien plus qu’un salon, {salonName} est un espace dédié à la mise en valeur de votre
            beauté, dans un cadre chaleureux, moderne et professionnel.
          </p>
          <ul className="mt-7 space-y-3.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3 text-[15px] text-ink">
                <CheckBoxIcon className="shrink-0 text-[22px] text-gold-deep" />
                {point}
              </li>
            ))}
          </ul>
          <Link href="/le-salon" className={`group mt-9 ${pillClasses('solid', 'md')}`}>
            Découvrir le salon
            <ArrowRightIcon className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Portrait et largeur limitée : la photo vient d'une vidéo verticale en basse définition. */}
        <div data-reveal className="lg:flex lg:justify-end">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-sand sm:aspect-[16/10] lg:aspect-[4/5] lg:max-w-[440px]">
            <Image
              src={MEDIAS.salonCoin.src}
              alt={MEDIAS.salonCoin.alt}
              fill
              sizes="(min-width: 1024px) 440px, 100vw"
              className="object-cover object-[50%_60%]"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
