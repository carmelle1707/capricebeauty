import type { SVGProps } from 'react';

/**
 * Pictogrammes du site, dessinés à la main sur une grille de 24 et en trait fin, pour
 * rester dans la finesse des maquettes. Décoratifs par défaut (`aria-hidden`) : le texte
 * qui les accompagne porte le sens.
 */
type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Sac de la barre « Panier » (planche 04, page Produits). */
export function BagIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 8.5h13l-1 11.5h-11l-1-11.5Z" />
      <path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" />
    </Icon>
  );
}

/** Menu latéral des espaces de gestion (planche 04). */
export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4Z" />
    </Icon>
  );
}

/** Billet : rubrique Caisse. */
export function CashIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="6.5" width="17" height="11" rx="1.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6.5 9.5v5M17.5 9.5v5" />
    </Icon>
  );
}

export function InboxIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 13.5 6.5 5h11l2.5 8.5V19H4Z" />
      <path d="M4 13.5h4.5l1 2h5l1-2H20" />
    </Icon>
  );
}

export function BoxIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m12 3.5 8 4v9l-8 4-8-4v-9Z" />
      <path d="m4 7.5 8 4 8-4M12 11.5v9" />
    </Icon>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" />
    </Icon>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </Icon>
  );
}

export function LogoutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 4.5H6.5v15H14" />
      <path d="M10.5 12H20m-3-3 3 3-3 3" />
    </Icon>
  );
}

/** Champs de l'écran de connexion (planche 04). */
export function MailIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </Icon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2.5" />
    </Icon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </Icon>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.3 7.4A15.6 15.6 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4.4-1.1" />
      <path d="M9.9 10a2.8 2.8 0 0 0 4 4" />
      <path d="m3.5 3.5 17 17" />
    </Icon>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 12h12" />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 6v12M6 12h12" />
    </Icon>
  );
}

export function PinIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </Icon>
  );
}

/** Étoile à quatre branches des maquettes (barre du haut). */
export function SparkleIcon(props: IconProps) {
  return (
    <Icon {...props} stroke="none" fill="currentColor">
      <path d="M12 2.5c.5 4.6 2.4 6.9 7.5 9.5-5.1 2.6-7 4.9-7.5 9.5-.5-4.6-2.4-6.9-7.5-9.5 5.1-2.6 7-4.9 7.5-9.5Z" />
    </Icon>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12h15.5M14 6.5l5.5 5.5-5.5 5.5" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 7h17M3.5 12h17M3.5 17h17" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />
    </Icon>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 17 17 7M8.5 7H17v8.5" />
    </Icon>
  );
}

/** Carte de prestation : tarif (étiquette). */
export function TagIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 12.3V4.8c0-.7.6-1.3 1.3-1.3h7.5l8.2 8.2a1.3 1.3 0 0 1 0 1.8l-7.3 7.3a1.3 1.3 0 0 1-1.8 0L3.5 12.3Z" />
      <circle cx="8.3" cy="8.3" r="1.4" />
    </Icon>
  );
}

/** Carte de prestation : durée. */
export function ClockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Icon>
  );
}

/** Réassurance : « Qualité & soin ». */
export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="M7.5 13h.01M12 13h.01M16.5 13h.01M7.5 16.5h.01M12 16.5h.01" strokeWidth={2} />
    </Icon>
  );
}

/** Réassurance : « Équipe professionnelle ». */
export function ShieldCheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.3 7.5 9.5 4.4-1.2 7.5-4.9 7.5-9.5V6L12 3Z" />
      <path d="m8.8 12.2 2.3 2.3 4.3-4.6" />
    </Icon>
  );
}

/** Contact : téléphone. */
export function PhoneIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.6 3.5h2.6l1.4 4-2 1.3a11.5 11.5 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1Z" />
    </Icon>
  );
}

/** Le salon : « Confort » (fauteuil). */
export function ArmchairIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 11V7.5A2.5 2.5 0 0 1 8.5 5h7A2.5 2.5 0 0 1 18 7.5V11" />
      <path d="M4 11.5a2 2 0 1 1 4 0V14h8v-2.5a2 2 0 1 1 4 0V17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5.5Z" />
      <path d="M6.5 18v1.5M17.5 18v1.5" />
    </Icon>
  );
}

/** Le salon : « Professionnalisme » (équipe). */
export function TeamIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8" r="3" />
      <path d="M6.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <path d="M17.2 6.2a2.4 2.4 0 1 1 1.3 4.4M20.8 17.5c-.3-1.8-1.2-3-2.6-3.6" />
      <path d="M6.8 6.2a2.4 2.4 0 1 0-1.3 4.4M3.2 17.5c.3-1.8 1.2-3 2.6-3.6" />
    </Icon>
  );
}

/** Comptes de connexion : une clé. */
export function KeyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="15" r="3.5" />
      <path d="M10.5 12.5 19 4M15.5 7.5l2.5 2.5M13.5 9.5l2 2" />
    </Icon>
  );
}

/** Fiches clientes : une fiche cartonnée avec un portrait. */
export function ClientIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="1.5" />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M8 16.5c.6-1.8 2.1-2.8 4-2.8s3.4 1 4 2.8" />
    </Icon>
  );
}

/** Réassurance : « Cadre agréable ». */
export function LeafIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 19c0-8 5.5-13.5 15-14-.4 9.6-6 15-14 15" />
      <path d="M4 20c3-4 6.5-7.5 11-10" />
    </Icon>
  );
}

/** Réassurance : « Résultat durable ». */
export function DiamondIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.5 4h11L21 9l-9 11L3 9l3.5-5Z" />
      <path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5" />
    </Icon>
  );
}

/** Case cochée de la maquette « Le salon ». */
export function CheckBoxIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
      <path d="m7.8 12.3 2.9 2.9 5.6-6" />
    </Icon>
  );
}

/** Bulle de discussion WhatsApp, en trait, avec le combiné plein. */
export function WhatsAppIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.2 19.8l1.2-3.9a7.9 7.9 0 1 1 2.8 2.7Z" />
      <path
        stroke="none"
        fill="currentColor"
        d="M9.1 7.9c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.3 0 .5-.1.7l-.5.6c-.1.2-.1.4 0 .5.6 1 1.4 1.8 2.4 2.4.2.1.4.1.5 0l.6-.5c.2-.2.4-.2.7-.1l1.7.7c.3.1.4.3.4.5v.5c0 .3-.2.7-.6.9-.6.3-1.6.5-2.7.1-2.2-.8-3.9-2.5-4.7-4.7-.4-1.1-.2-2.1.1-2.7Z"
      />
    </Icon>
  );
}
