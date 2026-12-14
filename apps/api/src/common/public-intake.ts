import { BadRequestException } from '@nestjs/common';
import { toWhatsAppNumber } from '@caprice/validation';
import type { Prisma } from '../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

/**
 * Outils communs aux formulaires publics (demande de rendez-vous, commande) :
 * même format d'erreur, même fiche cliente, même numérotation, même lien WhatsApp.
 */

/** Formulaires publics : 5 envois par quart d'heure et par adresse IP (réglable), par formulaire. */
export const PUBLIC_FORM_LIMIT = {
  default: { limit: () => Number(process.env.PUBLIC_FORM_RATE_LIMIT ?? 5), ttl: 15 * 60_000 },
};

/** Erreur de validation sur un champ précis, au format du `ZodValidationPipe`. */
export const fieldError = (field: string, message: string) =>
  new BadRequestException({
    code: 'VALIDATION_ERROR',
    message: 'Certaines informations sont invalides.',
    details: [{ path: field, message }],
  });

/**
 * Fiche cliente par numéro (clé anti-doublon). Une fiche fusionnée renvoie vers la fiche
 * qui l'a absorbée. Une fiche existante n'est jamais modifiée par un formulaire public :
 * la réception garde la main sur le nom enregistré.
 */
export async function findOrCreateCustomerByPhone(
  tx: Tx,
  input: { firstName: string; lastName: string | null; phone: string },
): Promise<string> {
  // Deux envois simultanés avec le même numéro : la contrainte d'unicité tranche
  // (ON CONFLICT DO NOTHING), puis les deux lisent la même fiche.
  await tx.customer.createMany({
    data: [
      {
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        phoneE164: input.phone,
        whatsappE164: input.phone,
        source: 'WEBSITE',
      },
    ],
    skipDuplicates: true,
  });
  const customer = await tx.customer.findUniqueOrThrow({ where: { phoneE164: input.phone } });
  return customer.mergedIntoId ?? customer.id;
}

/** Numéro lisible et sans trou : RDV-2026-00001, CMD-2026-00001 (compteur verrouillé par la transaction). */
export async function nextDocumentNumber(
  tx: Tx,
  key: 'RDV' | 'CMD' | 'VTE' | 'PAY',
  year: number,
): Promise<string> {
  const [row] = await tx.$queryRaw<{ lastValue: number }[]>`
    INSERT INTO document_sequences ("key", "year", "lastValue") VALUES (${key}, ${year}, 1)
    ON CONFLICT ("key", "year") DO UPDATE SET "lastValue" = document_sequences."lastValue" + 1
    RETURNING "lastValue"`;
  return `${key}-${year}-${String(row!.lastValue).padStart(5, '0')}`;
}

/** Lien wa.me vers un numéro E.164, message prérempli. */
export function whatsAppLink(e164: string, body: string): string {
  return `https://wa.me/${toWhatsAppNumber(e164)}?text=${encodeURIComponent(body)}`;
}
