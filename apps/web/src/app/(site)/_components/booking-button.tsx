import Link from 'next/link';
import { WhatsAppIcon } from '@/components/brand/icons';

const variants = {
  /** Cerclé, comme dans l'en-tête des maquettes. */
  outline: 'h-11 border border-ink/80 px-6 text-ink hover:bg-ink hover:text-cream',
  /** Plein, comme le bouton mobile du Hero. */
  solid: 'h-12 bg-espresso px-7 text-cream hover:bg-ink',
  /** Sur fond brun (pied de page). */
  light: 'h-11 border border-cream/60 px-6 text-cream hover:bg-cream hover:text-espresso',
} as const;

/**
 * Bouton « Réserver ». Il ouvre WhatsApp quand le numéro du salon est renseigné (l'icône
 * le signale), sinon il mène à la page Contact.
 */
export function BookingButton({
  href,
  external,
  variant = 'outline',
  label = 'Réserver',
  className = '',
}: {
  href: string;
  external: boolean;
  variant?: keyof typeof variants;
  label?: string;
  className?: string;
}) {
  const classes = `inline-flex items-center justify-center gap-2.5 rounded-full text-[15px] font-medium transition-colors duration-300 ${variants[variant]} ${className}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        <WhatsAppIcon className="text-[19px]" />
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
