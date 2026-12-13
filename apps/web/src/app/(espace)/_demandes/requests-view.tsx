'use client';

import type { BookingRequestDto } from '@caprice/types';
import { FormMessage } from '@/components/ui/form';
import { formatPhone } from '@/lib/format';
import { whatsappHref } from '@/lib/site';
import { useApiResource } from '@/lib/use-api-resource';

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Abidjan',
});

const dayOnly = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/**
 * Demandes de rendez-vous reçues du site, en attente. La confirmation d'un créneau se fera
 * dans le planning (étape « Espace réception ») ; ici, la réception voit qui rappeler.
 */
export function RequestsView() {
  const requests = useApiResource<BookingRequestDto[]>('/booking-requests');

  return (
    <div>
      <div className="max-w-xl">
        <h1 className="font-display text-[2.4rem] leading-tight text-ink">
          Demandes de rendez-vous
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
          Demandes envoyées depuis le site, les plus récentes en premier. Aucun créneau n’est
          réservé tant que le salon ne l’a pas confirmé à la cliente.
        </p>
      </div>

      <div className="mt-8">
        {requests.error ? <FormMessage>{requests.error}</FormMessage> : null}
        {requests.data === null && !requests.error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement des demandes…
          </p>
        ) : null}
        {requests.data?.length === 0 ? (
          <p className="rounded-[3px] border border-line bg-white/60 px-5 py-6 text-[15px] text-cocoa">
            Aucune demande en attente.
          </p>
        ) : null}
      </div>

      {requests.data && requests.data.length > 0 ? (
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {requests.data.map((r) => {
            const name = [r.customer.firstName, r.customer.lastName].filter(Boolean).join(' ');
            const wish = [
              r.requestedDate ? dayOnly.format(new Date(`${r.requestedDate}T00:00:00Z`)) : null,
              r.requestedTimeNote?.toLowerCase(),
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <li key={r.id} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-[16px] font-semibold text-ink">{name}</span>
                    <span className="text-[13px] text-muted tabular-nums">
                      {r.reference} · reçue le {dateTime.format(new Date(r.createdAt))}
                    </span>
                  </p>
                  <p className="mt-1 text-[15px] text-ink">{r.subject}</p>
                  <p className="mt-0.5 text-[14px] text-cocoa">
                    {wish ? `Souhait : ${wish}` : 'Pas de date indiquée'}
                  </p>
                  {r.message ? (
                    <p className="mt-2 max-w-2xl border-l-2 border-gold-line/60 pl-3 text-[14px] leading-relaxed text-cocoa">
                      {r.message}
                    </p>
                  ) : null}
                </div>
                {r.customer.phoneE164 ? (
                  <div className="flex flex-wrap items-start gap-x-4 gap-y-1 text-[14px] md:flex-col md:items-end">
                    <a
                      href={`tel:${r.customer.phoneE164}`}
                      className="font-medium text-ink tabular-nums underline-offset-4 hover:underline"
                    >
                      {formatPhone(r.customer.phoneE164)}
                    </a>
                    <a
                      href={whatsappHref(
                        r.customer.phoneE164,
                        `Bonjour ${r.customer.firstName}, nous avons bien reçu votre demande de rendez-vous (${r.reference}).`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cocoa underline-offset-4 hover:text-ink hover:underline"
                    >
                      Répondre sur WhatsApp
                    </a>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
