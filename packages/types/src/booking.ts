/** Réponse à une demande de rendez-vous envoyée depuis le site. */
export interface BookingRequestResultDto {
  /** Référence lisible, ex. RDV-2026-00012. */
  reference: string;
  /** Lien WhatsApp vers le salon avec le récapitulatif ; null si aucun numéro n'est configuré. */
  whatsappUrl: string | null;
}

/** Demande de rendez-vous telle que la réception la voit (statut « demandé »). */
export interface BookingRequestDto {
  id: string;
  reference: string;
  createdAt: string;
  customer: {
    id: string;
    firstName: string;
    lastName: string | null;
    phoneE164: string | null;
  };
  /** Prestation(s) demandée(s), ou famille / « à préciser ». */
  subject: string;
  /** AAAA-MM-JJ */
  requestedDate: string | null;
  requestedTimeNote: string | null;
  message: string | null;
  /** Durée prévue par le catalogue pour la prestation choisie ; null si à préciser. */
  durationMinutes: number | null;
}
