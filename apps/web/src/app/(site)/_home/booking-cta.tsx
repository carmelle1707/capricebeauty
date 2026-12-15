import Image from 'next/image';
import { IllustrationTag } from '@/components/illustration-tag';
import { IMAGES } from '@/content/images';
import { BookingButton } from '../_components/booking-button';
import { CtaRing } from './cta-ring';
import { Container } from './section-title';

const PHOTO = IMAGES.hsTressage;

/**
 * Appel à la réservation (bandeau « Envie d'une prestation ? » de la planche) : le geste du
 * tressage à gauche, l'invitation à droite (empilés sur mobile).
 */
export function BookingCta({ booking }: { booking: { href: string; external: boolean } }) {
  return (
    <section aria-labelledby="reserver-titre" className="py-16 lg:py-24">
      <Container>
        <div
          data-reveal
          className="relative grid overflow-hidden rounded-[20px] bg-sand md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div
            data-curtain
            className="relative aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[360px]"
          >
            <Image
              src={PHOTO.src}
              alt={PHOTO.alt}
              fill
              sizes="(min-width: 768px) 42vw, 100vw"
              className="object-cover object-[60%_45%]"
            />
            <IllustrationTag media={PHOTO} className="bottom-2.5 left-2.5" />
          </div>
          <div className="relative px-6 py-12 text-center sm:px-12 lg:py-20">
            <Ornament className="absolute -top-6 -left-10 w-56 sm:w-72" />
            <Ornament className="absolute -right-10 -bottom-6 w-56 rotate-180 sm:w-72" />
            <h2
              id="reserver-titre"
              className="relative font-display text-[2.1rem] leading-tight font-medium text-ink lg:text-[2.9rem]"
            >
              Envie d’une prestation&nbsp;?
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-cocoa lg:text-base">
              {booking.external
                ? 'Réservez votre créneau dès maintenant sur WhatsApp.'
                : 'Contactez-nous pour réserver votre créneau.'}
            </p>
            <div className="relative mt-12 mb-4">
              <CtaRing>
                <BookingButton
                  {...booking}
                  variant="solid"
                  size="lg"
                  label={booking.external ? 'Réserver sur WhatsApp' : 'Nous contacter'}
                />
              </CtaRing>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Deux filets dorés courbes, rappel de l'arc du Hero. */
function Ornament({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 120"
      fill="none"
      className={`pointer-events-none ${className}`}
    >
      <path
        d="M0 110C60 40 150 14 300 18"
        stroke="#b48e57"
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />
      <path d="M0 120C70 58 160 34 300 40" stroke="#b48e57" strokeOpacity={0.3} strokeWidth={1} />
    </svg>
  );
}
