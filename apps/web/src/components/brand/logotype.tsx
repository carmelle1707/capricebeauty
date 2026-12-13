/**
 * Logotype redessiné d'après les maquettes : « CAPRICE » plein, « BEAUTY » plus clair,
 * souligné d'un paraphe doré sous la jonction des deux mots. C'est du vrai texte
 * (net à toutes les tailles, lisible par les moteurs) ; seul le paraphe est un tracé.
 * À remplacer par le logo officiel du salon s'il existe.
 */
export function Logotype({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const main = tone === 'dark' ? 'text-ink' : 'text-cream';
  const second = tone === 'dark' ? 'text-bark' : 'text-cream/75';
  return (
    <span
      className={`relative inline-block font-display leading-none tracking-[0.015em] whitespace-nowrap ${className}`}
    >
      <span className={`font-semibold ${main}`}>CAPRICE</span>{' '}
      <span className={`font-medium ${second}`}>BEAUTY</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        className="absolute top-full left-[38%] mt-[0.06em] h-[0.3em] w-[30%] text-gold-line"
      >
        <path d="M1 7.5C24 12 58 11.5 99 1.5C61 9.8 27 10.6 1 7.5Z" fill="currentColor" />
      </svg>
    </span>
  );
}
