import type { PublicSettingsDto } from '@caprice/types';
import { formatClock } from '@caprice/validation';
import type { Metadata } from 'next';
import Image from 'next/image';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ClockIcon,
  PhoneIcon,
  PinIcon,
  WhatsAppIcon,
} from '@/components/brand/icons';
import { IllustrationTag } from '@/components/illustration-tag';
import { EXPERTISES } from '@/content/expertises';
import { IMAGES } from '@/content/images';
import { formatPhone } from '@/lib/format';
import { getPublicServices } from '@/lib/public-services';
import { getPublicSettings } from '@/lib/public-settings';
import { fullLocation, WEEKDAY_NAMES, whatsappHref } from '@/lib/site';
import { Container } from '../_home/section-title';
import { BookingForm, type SubjectGroup } from './booking-form';

export const metadata: Metadata = {
  title: 'Contact et rendez-vous',
  description:
    'Une question, une demande de rendez-vous ou une commande ? Contactez Caprice Beauty sur WhatsApp, par téléphone ou via le formulaire.',
};

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const PORTRAIT = IMAGES.hsNaturel;

interface ContactRow {
  icon: Icon;
  title: string;
  detail: ReactNode;
  href?: string;
  external?: boolean;
}

/** Horaires saisis, regroupés quand plusieurs jours qui se suivent sont identiques. */
function hoursLines(settings: PublicSettingsDto | null): string[] {
  const days = (settings?.openingHours ?? [])
    .filter((h) => h.isClosed || h.isOnRequest || (h.openMinute !== null && h.closeMinute !== null))
    .sort((a, b) => a.weekday - b.weekday)
    .map((h) => ({
      weekday: h.weekday,
      text: h.isClosed
        ? 'fermé'
        : h.isOnRequest
          ? 'sur rendez-vous'
          : `${formatClock(h.openMinute!)} – ${formatClock(h.closeMinute!)}`,
    }));
  const lines: string[] = [];
  for (let i = 0; i < days.length;) {
    let j = i;
    while (
      j + 1 < days.length &&
      days[j + 1]!.text === days[i]!.text &&
      days[j + 1]!.weekday === days[j]!.weekday + 1
    ) {
      j += 1;
    }
    const first = WEEKDAY_NAMES[days[i]!.weekday - 1]!;
    const last = WEEKDAY_NAMES[days[j]!.weekday - 1]!;
    lines.push(
      `${i === j ? first : `${first.slice(0, 3)}. – ${last.slice(0, 3)}.`} : ${days[i]!.text}`,
    );
    i = j + 1;
  }
  return lines;
}

/** Contact / Réservation (planche 04) : moyens de contact, plan, demande de rendez-vous. */
export default async function ContactPage() {
  const [settings, catalog] = await Promise.all([getPublicSettings(), getPublicServices()]);
  const location = fullLocation(settings);
  const hours = hoursLines(settings);
  const mapsHref =
    settings?.googleMapsUrl ??
    (location
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
      : null);

  const rows: ContactRow[] = [];
  if (settings?.whatsappE164) {
    rows.push({
      icon: WhatsAppIcon,
      title: 'WhatsApp',
      detail: (
        <>
          Réponse rapide ·{' '}
          <span className="whitespace-nowrap">{formatPhone(settings.whatsappE164)}</span>
        </>
      ),
      href: whatsappHref(settings.whatsappE164, `Bonjour ${settings.salonName},`),
      external: true,
    });
  }
  if (settings?.phoneE164) {
    rows.push({
      icon: PhoneIcon,
      title: 'Téléphone',
      detail: (
        <>
          Nous appeler ·{' '}
          <span className="whitespace-nowrap">{formatPhone(settings.phoneE164)}</span>
        </>
      ),
      href: `tel:${settings.phoneE164}`,
    });
  }
  if (location) {
    rows.push({
      icon: PinIcon,
      title: 'Adresse',
      detail: location,
      href: mapsHref ?? undefined,
      external: true,
    });
  }
  if (hours.length > 0) {
    rows.push({
      icon: ClockIcon,
      title: 'Horaires',
      detail: hours.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      )),
    });
  }

  // Liste du formulaire : les quatre familles, et leurs prestations quand elles sont saisies.
  const groups: SubjectGroup[] = catalog
    ? catalog.map((c) => ({
        slug: c.slug,
        name: c.name,
        services: c.services.map((s) => ({ id: s.id, name: s.name })),
      }))
    : EXPERTISES.map((e) => ({ slug: e.slug, name: e.name, services: [] }));

  return (
    <Container className="pt-12 pb-20 lg:pt-16 lg:pb-28">
      <header className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-medium text-ink lg:text-[3.4rem]">
          Contactez-nous
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-cocoa lg:text-base">
          Une question, une demande de rendez-vous ou une commande ? Nous sommes à votre écoute.
        </p>
      </header>

      <div className="mx-auto mt-10 grid max-w-5xl gap-6 lg:mt-14 lg:grid-cols-2 lg:gap-8">
        {rows.length > 0 ? (
          <ul className="divide-y divide-line/80 self-start rounded-[16px] border border-line/80 bg-white/55">
            {rows.map((row) => (
              <li key={row.title}>
                <ContactItem row={row} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="self-start rounded-[16px] border border-line/80 bg-white/55 px-6 py-8 text-[15px] leading-relaxed text-cocoa">
            Les coordonnées du salon seront bientôt indiquées ici. En attendant, envoyez votre
            demande avec le formulaire ci-dessous.
          </p>
        )}

        {mapsHref ? (
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex min-h-[220px] flex-col items-center justify-center overflow-hidden rounded-[16px] border border-line/80 bg-sand px-6 py-10 text-center"
          >
            {/* Trame de plan, purement indicative : le vrai plan s'ouvre dans Google Maps. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 opacity-60 [background-image:linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] [background-size:44px_44px]"
            />
            <span className="relative grid size-12 place-items-center rounded-full bg-espresso text-cream shadow-sm">
              <PinIcon className="text-xl" />
            </span>
            <span className="relative mt-4 font-display text-[1.35rem] text-ink">
              {settings?.salonName ?? 'Caprice Beauty'}
            </span>
            {location ? (
              <span className="relative mt-1 text-[14px] text-cocoa">{location}</span>
            ) : null}
            <span className="relative mt-4 inline-flex items-center gap-1.5 text-[14px] font-medium text-ink underline-offset-4 group-hover:underline">
              Ouvrir le plan
              <ArrowUpRightIcon className="text-base" />
            </span>
          </a>
        ) : null}
      </div>

      <section
        id="rendez-vous"
        aria-labelledby="rdv-titre"
        className="mx-auto mt-16 grid max-w-5xl scroll-mt-28 gap-8 lg:mt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10"
      >
        {/* Visuel d'illustration : ni une cliente ni une employée du salon. */}
        <figure className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-sand lg:sticky lg:top-28 lg:aspect-[4/5] lg:self-start">
          <Image
            src={PORTRAIT.src}
            alt={PORTRAIT.alt}
            fill
            sizes="(min-width: 1024px) 400px, 100vw"
            className="object-cover object-[50%_30%]"
          />
          <IllustrationTag media={PORTRAIT} />
        </figure>
        <div>
          <div className="text-center lg:text-left">
            <h2
              id="rdv-titre"
              className="font-display text-[2rem] leading-tight font-medium text-ink lg:text-[2.6rem]"
            >
              Prendre rendez-vous
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-cocoa lg:mx-0">
              Dites-nous ce qui vous ferait plaisir et quand vous êtes disponible : le salon vous
              recontacte pour confirmer le créneau.
            </p>
          </div>
          <div className="mt-8 rounded-[18px] border border-line/80 bg-cream-header/60 p-5 sm:p-8 lg:mt-10">
            <BookingForm groups={groups} timeZone={settings?.timezone ?? 'Africa/Abidjan'} />
          </div>
        </div>
      </section>

      {settings?.whatsappE164 ? (
        <p className="mx-auto mt-10 max-w-3xl text-center text-[15px] text-cocoa">
          Vous préférez écrire directement ?{' '}
          <a
            href={whatsappHref(settings.whatsappE164, `Bonjour ${settings.salonName},`)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline underline-offset-4 hover:text-cocoa"
          >
            Écrire au salon sur WhatsApp
          </a>
        </p>
      ) : null}
    </Container>
  );
}

function ContactItem({ row }: { row: ContactRow }) {
  const Icon = row.icon;
  const content = (
    <>
      <Icon className="mt-0.5 shrink-0 text-[22px] text-gold-deep" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">{row.title}</span>
        <span className="mt-0.5 block text-[14px] leading-snug text-cocoa">{row.detail}</span>
      </span>
      {row.href ? (
        <ArrowRightIcon className="mt-1 shrink-0 text-lg text-cocoa transition-transform duration-300 group-hover:translate-x-1" />
      ) : null}
    </>
  );
  const classes = 'group flex items-start gap-4 px-5 py-5 sm:px-6';
  return row.href ? (
    <a
      href={row.href}
      {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`${classes} transition-colors hover:bg-white/70`}
    >
      {content}
    </a>
  ) : (
    <div className={classes}>{content}</div>
  );
}
