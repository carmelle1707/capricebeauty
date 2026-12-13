import { BookingButton } from '../_components/booking-button';
import { Container } from './section-title';

/**
 * Appel à la réservation (bandeau « Envie d'une prestation ? » de la planche). La maquette
 * l'accompagne d'une photo du salon ; sans photo disponible, le bandeau est composé sans
 * image plutôt que de répéter un troisième emplacement vide sur la page.
 */
export function BookingCta({ booking }: { booking: { href: string; external: boolean } }) {
  return (
    <section aria-labelledby="reserver-titre" className="py-16 lg:py-24">
      <Container>
        <div
          data-reveal
          className="relative overflow-hidden rounded-[20px] bg-sand px-6 py-14 text-center sm:px-12 lg:py-20"
        >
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
          <div className="relative mt-8">
            <BookingButton
              {...booking}
              variant="solid"
              size="lg"
              label={booking.external ? 'Réserver sur WhatsApp' : 'Nous contacter'}
            />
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
