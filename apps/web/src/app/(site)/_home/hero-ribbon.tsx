/**
 * Arc doré du coin inférieur gauche du Hero (planche 04, ordinateur), tracé au chargement.
 *
 * Un ruban 3D puis une « tresse d'or » 3D ont accompagné le Hero ; la tresse a été retirée
 * le 18 décembre 2026 à la demande de la propriétaire. L'arc reste un simple dessin.
 */
export function HeroRibbon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 260"
      fill="none"
      className="pointer-events-none absolute bottom-0 left-0 hidden aspect-[420/260] w-[12%] max-w-[210px] lg:block"
    >
      <defs>
        <linearGradient id="hero-gold" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8a5f2a" />
          <stop offset="0.45" stopColor="#d9b77d" />
          <stop offset="0.7" stopColor="#b48e57" />
          <stop offset="1" stopColor="#e8d2a6" />
        </linearGradient>
      </defs>
      <path
        d="M-10 262C40 150 150 96 300 92"
        pathLength={1}
        strokeDasharray={1}
        stroke="url(#hero-gold)"
        strokeWidth={20}
        strokeLinecap="round"
        className="animate-draw [animation-delay:0.35s]"
      />
      <path
        d="M-10 214C60 120 190 72 420 78"
        pathLength={1}
        strokeDasharray={1}
        stroke="#b48e57"
        strokeOpacity={0.55}
        strokeWidth={2.4}
        className="animate-draw [animation-delay:0.6s]"
      />
    </svg>
  );
}
