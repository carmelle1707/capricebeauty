import type { ComponentType, SVGProps } from 'react';
import { DiamondIcon, LeafIcon, ShieldCheckIcon, SparkleIcon } from '@/components/brand/icons';
import { Container } from './section-title';

/** Bande de réassurance juste sous le Hero (textes de la planche 04). */
const PROMISES: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string }[] = [
  { icon: ShieldCheckIcon, label: 'Expertise professionnelle' },
  { icon: LeafIcon, label: 'Cadre agréable et confortable' },
  { icon: DiamondIcon, label: 'Produits de qualité' },
  { icon: SparkleIcon, label: 'Équipe à votre écoute' },
];

export function Reassurance() {
  return (
    <section aria-label="Nos engagements" className="border-y border-line/80 bg-cream-header">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 py-8 lg:grid-cols-4 lg:gap-0 lg:py-7">
          {PROMISES.map(({ icon: Icon, label }, i) => (
            <li
              key={label}
              data-reveal
              className={`flex flex-col items-center gap-2.5 text-center lg:px-6 ${
                i > 0 ? 'lg:border-l lg:border-line' : ''
              }`}
            >
              <Icon className="shrink-0 text-[26px] text-gold-deep" />
              <span className="max-w-[11rem] text-[14px] leading-snug font-medium text-ink">
                {label}
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
