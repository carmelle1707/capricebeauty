import type { PublicSettingsDto } from '@caprice/types';
import type { ComponentType, SVGProps } from 'react';
import { CalendarIcon, CashIcon, SparkleIcon, WhatsAppIcon } from '@/components/brand/icons';
import { EXPERTISES } from '@/content/expertises';
import { Container } from './section-title';

interface Commitment {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  detail: string;
}

/**
 * Bande de réassurance, avant les infos pratiques. Comme chez Beauty Supply Cosmetics, des
 * engagements concrets et vérifiables plutôt que des qualités générales : chacun découle de ce
 * que le salon a réellement saisi (WhatsApp, moyens de paiement) ou de ce que fait la
 * plateforme (demande enregistrée, rappel de la réception). Un engagement sans donnée
 * derrière n'apparaît pas. Les coordonnées elles-mêmes restent dans « Infos pratiques ».
 */
export function Reassurance({ settings }: { settings: PublicSettingsDto | null }) {
  const promises: Commitment[] = [];
  if (settings?.whatsappE164) {
    promises.push({
      icon: WhatsAppIcon,
      title: 'Réponse sur WhatsApp',
      detail: 'Questions, tarifs et rendez-vous, au même endroit.',
    });
  }
  promises.push({
    icon: CalendarIcon,
    title: 'Rendez-vous confirmé par le salon',
    detail: 'Votre demande est enregistrée, la réception vous recontacte.',
  });
  const methods = settings?.paymentMethods.map((m) => m.label) ?? [];
  if (methods.length > 0) {
    promises.push({ icon: CashIcon, title: 'Paiement sur place', detail: methods.join(', ') });
  }
  promises.push({
    icon: SparkleIcon,
    title: `${EXPERTISES.length} savoir-faire`,
    detail: EXPERTISES.map((e) => e.shortName).join(', '),
  });

  return (
    <section aria-label="Nos engagements" className="border-y border-line/80 bg-cream-header">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 py-8 lg:flex lg:gap-0 lg:py-7">
          {promises.map(({ icon: Icon, title, detail }, i) => (
            <li
              key={title}
              data-reveal
              className={`flex flex-col items-center gap-2 text-center lg:flex-1 lg:px-6 ${
                i > 0 ? 'lg:border-l lg:border-line' : ''
              } ${promises.length % 2 === 1 && i === promises.length - 1 ? 'col-span-2' : ''}`}
            >
              <Icon aria-hidden="true" className="shrink-0 text-[26px] text-gold-deep" />
              <span className="max-w-[14rem] text-[14px] leading-snug font-medium text-ink">
                {title}
              </span>
              <span className="max-w-[15rem] text-[13px] leading-snug text-cocoa">{detail}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
