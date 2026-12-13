import type { PublicSettingsDto } from '@caprice/types';
import { formatClock } from '@caprice/validation';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logotype } from '@/components/brand/logotype';
import { formatPhone } from '@/lib/format';
import { bookingLink, configuredSocials, SITE_NAV, WEEKDAY_NAMES, whatsappHref } from '@/lib/site';
import { BookingButton } from './booking-button';

/**
 * Pied de page (absent des maquettes, dessiné dans la même famille) : fond espresso,
 * logotype clair. Chaque bloc n'apparaît que si le salon a renseigné l'information
 * correspondante dans les Paramètres : rien n'est affiché « pour remplir ».
 */
export function SiteFooter({ settings }: { settings: PublicSettingsDto | null }) {
  const socials = configuredSocials(settings);
  const address = settings
    ? [settings.addressLine, settings.district, settings.city].filter(Boolean)
    : [];
  const hours = (settings?.openingHours ?? [])
    .filter((h) => h.isClosed || h.isOnRequest || (h.openMinute !== null && h.closeMinute !== null))
    .sort((a, b) => a.weekday - b.weekday);
  const contacts = settings
    ? [
        settings.phoneE164 && {
          label: formatPhone(settings.phoneE164),
          href: `tel:${settings.phoneE164}`,
        },
        settings.whatsappE164 && {
          label: `WhatsApp ${formatPhone(settings.whatsappE164)}`,
          href: whatsappHref(settings.whatsappE164, `Bonjour ${settings.salonName},`),
          external: true,
        },
        settings.email && { label: settings.email, href: `mailto:${settings.email}` },
      ].filter((c): c is { label: string; href: string; external?: boolean } => Boolean(c))
    : [];

  return (
    <footer className="bg-espresso text-cream/80">
      <div className="mx-auto max-w-[1320px] px-5 pt-16 pb-10 sm:px-8 lg:px-14 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_repeat(3,1fr)] lg:gap-10">
          <div>
            <Link href="/" aria-label="Caprice Beauty, accueil" className="inline-block">
              <Logotype tone="light" className="text-[28px]" />
            </Link>
            {settings?.tagline ? (
              <p className="mt-6 max-w-xs font-display text-xl text-cream/85 italic">
                {settings.tagline}
              </p>
            ) : null}
            <div className="mt-8">
              <BookingButton
                {...bookingLink(settings)}
                variant="light"
                label="Prendre rendez-vous"
              />
            </div>
          </div>

          <FooterColumn title="Le site">
            <ul className="space-y-2.5">
              {SITE_NAV.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.label}</FooterLink>
                </li>
              ))}
            </ul>
          </FooterColumn>

          {address.length > 0 || contacts.length > 0 ? (
            <FooterColumn title={address.length > 0 ? 'Nous trouver' : 'Nous joindre'}>
              {address.length > 0 ? (
                <address className="not-italic">
                  {address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              ) : null}
              {settings?.googleMapsUrl ? (
                <p className="mt-2">
                  <FooterLink href={settings.googleMapsUrl} external>
                    Itinéraire Google Maps
                  </FooterLink>
                </p>
              ) : null}
              {contacts.length > 0 ? (
                <ul className="mt-5 space-y-2.5">
                  {contacts.map((c) => (
                    <li key={c.href}>
                      <FooterLink href={c.href} external={c.external}>
                        {c.label}
                      </FooterLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </FooterColumn>
          ) : null}

          {hours.length > 0 ? (
            <FooterColumn title="Horaires">
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 tabular-nums">
                {hours.map((h) => (
                  <div key={h.weekday} className="contents">
                    <dt>{WEEKDAY_NAMES[h.weekday - 1]}</dt>
                    <dd className="text-cream">
                      {h.isClosed
                        ? 'Fermé'
                        : h.isOnRequest
                          ? 'Sur rendez-vous'
                          : `${formatClock(h.openMinute!)} – ${formatClock(h.closeMinute!)}`}
                    </dd>
                  </div>
                ))}
              </dl>
            </FooterColumn>
          ) : null}
        </div>

        <div className="mt-16 flex flex-col gap-5 border-t border-cream/15 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          {socials.length > 0 ? (
            <ul aria-label="Réseaux sociaux" className="flex flex-wrap gap-x-6 gap-y-2">
              {socials.map((s) => (
                <li key={s.key}>
                  <FooterLink href={s.url} external>
                    {s.label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          ) : (
            <p>© Caprice Beauty</p>
          )}
          <p className="flex gap-6">
            {socials.length > 0 ? <span>© Caprice Beauty</span> : null}
            <FooterLink href="/connexion">Espace équipe</FooterLink>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="text-[15px] leading-relaxed">
      <h2 className="mb-5 text-[11px] font-semibold tracking-[0.18em] text-gold-line uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

function FooterLink({
  href,
  external = false,
  children,
}: {
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  const className = 'transition-colors hover:text-cream hover:underline underline-offset-4';
  if (external || !href.startsWith('/')) {
    return (
      <a
        href={href}
        className={className}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
