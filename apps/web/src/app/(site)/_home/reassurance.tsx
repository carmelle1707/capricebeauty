import type { ComponentType, SVGProps } from 'react';
import { CalendarIcon, DiamondIcon, LeafIcon, ShieldCheckIcon } from '@/components/brand/icons';
import { Container } from './section-title';

/** Engagements de la bande de réassurance (texte de la maquette, variante 03). */
const PROMISES: { icon: ComponentType<SVGProps<SVGSVGElement>>; title: string; text: string }[] = [
  { icon: CalendarIcon, title: 'Qualité & soin', text: 'Des prestations soignées' },
  { icon: ShieldCheckIcon, title: 'Équipe professionnelle', text: 'À votre écoute' },
  { icon: LeafIcon, title: 'Cadre agréable', text: 'Un salon chaleureux' },
  { icon: DiamondIcon, title: 'Résultat durable', text: 'Une beauté qui vous ressemble' },
];

export function Reassurance() {
  return (
    <section aria-label="Nos engagements" className="border-y border-line/80 bg-cream-header">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 py-10 lg:grid-cols-4 lg:gap-0 lg:py-9">
          {PROMISES.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              data-reveal
              className={`flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:text-left lg:justify-center lg:px-6 ${
                i > 0 ? 'lg:border-l lg:border-line' : ''
              }`}
            >
              <Icon className="shrink-0 text-[28px] text-gold-deep" />
              <span>
                <span className="block text-[15px] font-semibold text-ink">{title}</span>
                <span className="mt-0.5 block text-[13px] text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
