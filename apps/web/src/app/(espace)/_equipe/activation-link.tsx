'use client';

import type { PasswordResetIssued } from '@caprice/types';
import { toWhatsAppNumber } from '@caprice/validation';
import { useState } from 'react';
import { Button, FormMessage } from '@/components/ui/form';
import { formatDateTime } from '@/lib/format';

/** Lien d'activation ou de réinitialisation, construit à partir du jeton émis par l'API. */
export function buildActivationUrl(token: string): string {
  return `${window.location.origin}/connexion/activer#jeton=${encodeURIComponent(token)}`;
}

/**
 * Affiche une seule fois le lien à transmettre : copie, ou message WhatsApp prérempli
 * si le numéro de la personne est connu (lien click-to-chat, rien n'est envoyé automatiquement).
 */
export function ActivationLinkPanel({
  issued,
  person,
  onDone,
}: {
  issued: PasswordResetIssued;
  person: { displayName: string; phone: string | null };
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const url = buildActivationUrl(issued.token);
  const firstName = person.displayName.split(' ')[0];
  const expires = formatDateTime(issued.expiresAt);
  const message =
    `Bonjour ${firstName}, voici votre lien personnel pour choisir votre mot de passe ` +
    `de l’espace Caprice Beauty : ${url}\n\nIl fonctionne une seule fois, jusqu’au ${expires}.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-5">
      <FormMessage tone="info">
        Ce lien ne sera plus affiché. Transmettez-le uniquement à {person.displayName} : il donne
        accès à son compte. Valable une seule fois, jusqu’au {expires}.
      </FormMessage>

      <div>
        <label htmlFor="activation-url" className="block text-sm font-medium text-ink">
          Lien d’activation
        </label>
        <input
          id="activation-url"
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-1.5 block h-11 w-full rounded-[3px] border border-line bg-sand/50 px-3 font-mono text-[13px] text-cocoa"
        />
        <p role="status" className="mt-1.5 h-4 text-[13px] text-success">
          {copied ? 'Lien copié.' : ''}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => void copy()}>
          Copier le lien
        </Button>
        {person.phone ? (
          <a
            href={`https://wa.me/${toWhatsAppNumber(person.phone)}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-[3px] border border-ink px-5 text-sm font-semibold tracking-wide text-ink transition-colors hover:bg-ink hover:text-cream"
          >
            Envoyer par WhatsApp
          </a>
        ) : null}
        <Button type="button" variant="quiet" onClick={onDone}>
          Terminé
        </Button>
      </div>
    </div>
  );
}
