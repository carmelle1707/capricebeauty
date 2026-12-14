/** Liens vers les réseaux sociaux : renseignés par le salon, tous facultatifs. */
export interface SocialLinks {
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  youtube?: string;
  snapchat?: string;
}

export interface OpeningHourDto {
  /** 1 = lundi … 7 = dimanche */
  weekday: number;
  isClosed: boolean;
  isOnRequest: boolean;
  /** Minutes depuis minuit (heure du salon), `null` si non renseigné. */
  openMinute: number | null;
  closeMinute: number | null;
}

export interface ClosureDayDto {
  id: string;
  /** Date au format AAAA-MM-JJ */
  date: string;
  reason: string | null;
}

/** Paramètres complets (espace de gestion). */
export interface SalonSettingsDto {
  salonName: string;
  tagline: string | null;
  addressLine: string | null;
  district: string | null;
  city: string | null;
  country: string;
  phoneE164: string | null;
  whatsappE164: string | null;
  email: string | null;
  googleMapsUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  socialLinks: SocialLinks;
  currency: string;
  timezone: string;
  locale: string;
  bookingMinNoticeHours: number | null;
  bookingMaxDaysAhead: number | null;
  slotStepMinutes: number;
  deliveryEnabled: boolean;
  defaultDeliveryFee: number | null;
  receptionistMaxDiscountPercent: number | null;
  receptionistCanVoidSameDay: boolean;
  receiptFooter: string | null;
  updatedAt: string;
  openingHours: OpeningHourDto[];
  closures: ClosureDayDto[];
}

/** Paramètres exposés au site public (aucune règle interne). */
export type PublicSettingsDto = Pick<
  SalonSettingsDto,
  | 'salonName'
  | 'tagline'
  | 'addressLine'
  | 'district'
  | 'city'
  | 'country'
  | 'phoneE164'
  | 'whatsappE164'
  | 'email'
  | 'googleMapsUrl'
  | 'latitude'
  | 'longitude'
  | 'socialLinks'
  | 'currency'
  | 'timezone'
  | 'locale'
  | 'deliveryEnabled'
  | 'defaultDeliveryFee'
  | 'openingHours'
  | 'closures'
>;
