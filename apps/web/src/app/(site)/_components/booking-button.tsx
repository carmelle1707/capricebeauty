import Link from 'next/link';
import { WhatsAppIcon } from '@/components/brand/icons';

const variants = {
  /** Cerclé, comme dans l'en-tête des maquettes. */
  outline: 'border border-ink/80 text-ink hover:bg-ink hover:text-cream',
  /** Plein, comme les boutons principaux du Hero. */
  solid: 'bg-espresso text-cream hover:bg-ink',
  /** Doré, comme « Réserver » dans l'en-tête de la planche 04 (texte blanc : contraste 5,3). */
  gold: 'bg-gold-deep text-white hover:bg-espresso',
  /** Clair, comme « Réserver sur WhatsApp » dans le Hero de la planche 04. */
  soft: 'border border-line bg-white/70 text-ink hover:border-gold-line hover:bg-white',
  /** Sur fond brun (pied de page). */
  light: 'border border-cream/60 text-cream hover:bg-cream hover:text-espresso',
} as const;

const sizes = {
  md: 'h-11 px-6 text-[15px]',
  lg: 'h-12 px-7 text-[15px] lg:h-14 lg:px-8 lg:text-base',
} as const;

export type PillVariant = keyof typeof variants;
export type PillSize = keyof typeof sizes;

/** Classes des boutons arrondis du site public (maquettes : en-tête et Hero). */
export function pillClasses(variant: PillVariant, size: PillSize = 'md'): string {
  return `inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition-colors duration-300 ${variants[variant]} ${sizes[size]}`;
}

/**
 * Bouton « Réserver ». Il ouvre WhatsApp quand le numéro du salon est renseigné (l'icône
 * le signale), sinon il mène à la page Contact.
 */
export function BookingButton({
  href,
  external,
  variant = 'outline',
  size = 'md',
  label = 'Réserver',
  className = '',
}: {
  href: string;
  external: boolean;
  variant?: PillVariant;
  size?: PillSize;
  label?: string;
  className?: string;
}) {
  const classes = `${pillClasses(variant, size)} ${className}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        <WhatsAppIcon className="text-[1.25em]" />
        {label}
        <span className="sr-only"> (ouvre WhatsApp)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {label}
    </Link>
  );
}
