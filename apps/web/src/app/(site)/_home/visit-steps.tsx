import { Container, Eyebrow } from './section-title';

/**
 * « Votre rendez-vous en 4 étapes » : le vrai parcours d'une cliente, du choix de la
 * prestation au moment passé au salon (format éditorial numéroté, dans l'esprit des
 * « gestes » de Beauty Supply Cosmetics). Chaque étape correspond à ce que fait le site ou la
 * réception : rien n'est promis que le salon ne fasse déjà.
 */
const STEPS = [
  {
    title: 'Choisissez',
    text: 'Parcourez nos univers et nos prestations, ou trouvez l’inspiration dans la galerie.',
  },
  {
    title: 'Écrivez-nous',
    text: 'Sur WhatsApp ou par le formulaire de demande de rendez-vous, en précisant vos envies.',
  },
  {
    title: 'Nous confirmons',
    text: 'La réception vous propose un créneau et vous indique la durée et le tarif.',
  },
  {
    title: 'Profitez',
    text: 'Le jour venu, installez-vous : notre équipe prend soin de vous.',
  },
];

export function VisitSteps() {
  return (
    <section aria-labelledby="etapes-titre" className="pb-14 lg:pb-20">
      <Container>
        <div data-reveal className="max-w-xl">
          <Eyebrow>Comment ça se passe</Eyebrow>
          <h2
            id="etapes-titre"
            className="mt-3 font-display text-[1.9rem] leading-tight font-medium text-ink lg:text-[2.4rem]"
          >
            Votre rendez-vous en 4 étapes
          </h2>
        </div>
        <ol className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4 lg:gap-x-10">
          {STEPS.map((step, i) => (
            <li key={step.title} data-reveal className="border-t border-gold-line/70 pt-5">
              <span
                aria-hidden="true"
                className="font-display text-[2.6rem] leading-none text-gold-deep italic"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 text-[16px] font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-cocoa">{step.text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
