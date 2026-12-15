/**
 * Vignette dessinée d'un produit, tant que le salon n'a pas ajouté sa photo : l'initiale du
 * produit en serif sur un fond sable, avec un filet doré. Elle ne montre aucun produit réel,
 * donc rien ne peut être pris pour la photo d'un article vendu.
 */
const TONES = ['bg-sand', 'bg-[#efe3d3]', 'bg-[#f3e9dc]', 'bg-[#e9dccb]'];

export function ProductVignette({ name, className = '' }: { name: string; className?: string }) {
  const letter = name.trim().charAt(0).toLocaleUpperCase('fr') || '·';
  const tone = TONES[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden ${tone} ${className}`}
    >
      <svg viewBox="0 0 200 200" fill="none" className="absolute inset-0 h-full w-full">
        <circle cx="100" cy="100" r="62" stroke="#b48e57" strokeOpacity="0.45" strokeWidth="1" />
        <path
          d="M-10 168C40 118 120 96 210 102"
          stroke="#b48e57"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
      </svg>
      <span className="relative font-display text-[3.4rem] leading-none text-gold-deep italic sm:text-[4rem]">
        {letter}
      </span>
    </div>
  );
}
