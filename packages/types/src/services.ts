/** Mode d'affichage du tarif d'une prestation. */
export const PRICE_TYPES = ['FIXED', 'FROM', 'RANGE', 'ON_QUOTE'] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export const PRICE_TYPE_LABELS: Readonly<Record<PriceType, string>> = {
  FIXED: 'Prix fixe',
  FROM: 'À partir de',
  RANGE: 'Fourchette',
  ON_QUOTE: 'Sur devis',
};

/** Prestation telle que publiée sur le site (montants en FCFA). */
export interface PublicServiceDto {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  priceType: PriceType;
  /** `null` si sur devis ou tarif non renseigné. */
  price: number | null;
  priceMax: number | null;
  durationMinutes: number;
}

export interface PublicServiceCategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  services: PublicServiceDto[];
}

/** Prestation dans l'espace de gestion : inclut les prestations masquées ou archivées. */
export interface ServiceDto extends PublicServiceDto {
  categoryId: string;
  isPublic: boolean;
  isActive: boolean;
  position: number;
  updatedAt: string;
}

export interface ServiceCategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  position: number;
  isPublic: boolean;
  isActive: boolean;
  services: ServiceDto[];
}
