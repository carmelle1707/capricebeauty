import type { PublicSettingsDto } from '@caprice/types';
import { formatClock } from '@caprice/validation';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import { ClockIcon, PhoneIcon, PinIcon } from '@/components/brand/icons';
import { formatPhone } from '@/lib/format';
import { WEEKDAY_NAMES, whatsappHref } from '@/lib/site';
import { OpeningStatus } from '../_components/opening-status';
import { Container } from './section-title';

/**
 * « Infos pratiques » : adresse, horaires et moyens de joindre le salon, juste sous la bande
 * de réassurance. Chaque colonne n'apparaît que si l'information est renseignée dans les
 * Paramètres ; sans aucune information, la section disparaît.
 */
export function PracticalInfo({ settings }: { settings: PublicSettingsDto | null }) {
  if (!settings) return null;
  const address = [settings.addressLine, settings.district, settings.city].filter(Boolean);
  const hours = settings.openingHours
    .filter((h) => h.isClosed || h.isOnRequest || (h.openMinute !== null && h.closeMinute !== null))
    .sort((a, b) => a.weekday - b.weekday);
  const contacts = [
    settings.phoneE164 && {
      label: formatPhone(settings.phoneE164),
      detail: 'Téléphone',
      href: `tel:${settings.phoneE164}`,
    },
    settings.whatsappE164 && {
      label: formatPhone(settings.whatsappE164),
      detail: 'WhatsApp',
      href: whatsappHref(settings.whatsappE164, `Bonjour ${settings.salonName},`),
      external: true,
    },
  ].filter((c): c is { label: string; detail: string; href: string; external?: boolean } =>
    Boolean(c),
  );

  if (address.length === 0 && hours.length === 0 && contacts.length === 0) return null;

  return (
    <section aria-labelledby="infos-titre" className="py-14 lg:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
          <div data-reveal>
            <h2
              id="infos-titre"
              className="font-display text-[1.9rem] leading-tight font-medium text-ink lg:text-[2.4rem]"
            >
              Infos pratiques
            </h2>
            <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-cocoa">
              Tout ce qu’il faut pour venir nous voir ou nous joindre.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:flex lg:gap-0">
            {address.length > 0 ? (
              <InfoColumn icon={PinIcon} title="Adresse">
                <address className="not-italic">
                  {address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
                {settings.googleMapsUrl ? (
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block font-medium text-ink underline underline-offset-4 hover:text-gold-deep"
                  >
                    Itinéraire
                    <span className="sr-only"> (ouvre Google Maps)</span>
                  </a>
                ) : null}
              </InfoColumn>
            ) : null}

            {hours.length > 0 ? (
              <InfoColumn icon={ClockIcon} title="Horaires">
                <OpeningStatus
                  hours={settings.openingHours}
                  closures={settings.closures}
                  timeZone={settings.timezone}
                  className="mb-2 block font-medium text-gold-deep"
                />
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 tabular-nums">
                  {hours.map((h) => (
                    <div key={h.weekday} className="contents">
                      <dt>{WEEKDAY_NAMES[h.weekday - 1]}</dt>
                      <dd className="text-ink">
                        {h.isClosed
                          ? 'Fermé'
                          : h.isOnRequest
                            ? 'Sur rendez-vous'
                            : `${formatClock(h.openMinute!)} – ${formatClock(h.closeMinute!)}`}
                      </dd>
                    </div>
                  ))}
                </dl>
              </InfoColumn>
            ) : null}

            {contacts.length > 0 ? (
              <InfoColumn icon={PhoneIcon} title="Nous joindre">
                <ul className="space-y-2.5">
                  {contacts.map((c) => (
                    <li key={c.href}>
                      <span className="block text-[12px] tracking-[0.12em] text-cocoa/80 uppercase">
                        {c.detail}
                      </span>
                      <a
                        href={c.href}
                        className="font-medium whitespace-nowrap text-ink tabular-nums underline-offset-4 hover:text-gold-deep hover:underline"
                        {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        {c.label}
                        {c.external ? <span className="sr-only"> (ouvre WhatsApp)</span> : null}
                      </a>
                    </li>
                  ))}
                </ul>
              </InfoColumn>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

function InfoColumn({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      data-reveal
      className="relative text-[15px] leading-relaxed text-cocoa lg:flex-1 lg:border-l lg:border-line lg:px-8 lg:first:border-l-0 lg:first:pl-0"
    >
      <h3 className="mb-3 flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.18em] text-ink uppercase">
        <Icon className="text-[18px] text-gold-deep" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </div>
  );
}
