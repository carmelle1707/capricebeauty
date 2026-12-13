import type { PublicSettingsDto, SocialLinks } from '@caprice/types';
import { toWhatsAppNumber } from '@caprice/validation';

/** Navigation principale du site public, dans l'ordre des maquettes. */
export const SITE_NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/prestations', label: 'Prestations' },
  { href: '/galerie', label: 'Galerie' },
  { href: '/le-salon', label: 'Le salon' },
  { href: '/contact', label: 'Contact' },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Les quatre expertises présentées sur les maquettes. */
export const EXPERTISES = ['Tresses afro', 'Perruques', 'Onglerie', 'Coiffure enfants'] as const;

export const SOCIAL_LABELS: Record<keyof SocialLinks, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  youtube: 'YouTube',
  snapchat: 'Snapchat',
};

/** Réseaux renseignés dans les Paramètres, dans un ordre stable. */
export function configuredSocials(settings: PublicSettingsDto | null) {
  if (!settings) return [];
  return (Object.keys(SOCIAL_LABELS) as (keyof SocialLinks)[]).flatMap((key) => {
    const url = settings.socialLinks[key];
    return url ? [{ key, label: SOCIAL_LABELS[key], url }] : [];
  });
}

export function whatsappHref(e164: string, message: string): string {
  return `https://wa.me/${toWhatsAppNumber(e164)}?text=${encodeURIComponent(message)}`;
}

/**
 * Cible du bouton « Réserver » : la discussion WhatsApp du salon si le numéro est renseigné,
 * sinon la page Contact. Le formulaire de demande enregistrée arrive en phase 3.
 */
export function bookingLink(settings: PublicSettingsDto | null) {
  if (settings?.whatsappE164) {
    return {
      href: whatsappHref(
        settings.whatsappE164,
        `Bonjour ${settings.salonName}, je souhaite prendre rendez-vous.`,
      ),
      external: true,
    } as const;
  }
  return { href: '/contact', external: false } as const;
}

/** Quartier (ou à défaut la ville) affiché dans la barre du haut. */
export function shortLocation(settings: PublicSettingsDto | null): string | null {
  return settings?.district ?? settings?.city ?? null;
}

export const WEEKDAY_NAMES = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const;
