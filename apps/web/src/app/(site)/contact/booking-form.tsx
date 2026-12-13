'use client';

import type { BookingRequestResultDto } from '@caprice/types';
import {
  addDays,
  BOOKING_MAX_DAYS_AHEAD,
  bookingRequestSchema,
  salonClock,
  TIME_PREFERENCE_LABELS,
  TIME_PREFERENCES,
} from '@caprice/validation';
import { type FormEvent, useRef, useState } from 'react';
import { WhatsAppIcon } from '@/components/brand/icons';
import { Field, FormMessage, SelectField, TextAreaField } from '@/components/ui/form';
import { ApiError, api } from '@/lib/api';
import { pillClasses } from '../_components/booking-button';

export interface SubjectGroup {
  slug: string;
  name: string;
  services: { id: string; name: string }[];
}

type Errors = Partial<Record<string, string>>;

/**
 * Demande de rendez-vous. Enregistrée par le salon, puis poursuivie sur WhatsApp : ce n'est
 * pas une réservation, aucun créneau n'est affiché ni promis.
 */
export function BookingForm({ groups, timeZone }: { groups: SubjectGroup[]; timeZone: string }) {
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<BookingRequestResultDto | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = String(data.get('subject') ?? '');
    const payload = {
      firstName: String(data.get('firstName') ?? ''),
      lastName: String(data.get('lastName') ?? ''),
      phone: String(data.get('phone') ?? ''),
      serviceId: subject.startsWith('service:') ? subject.slice(8) : null,
      familySlug: subject.startsWith('family:') ? subject.slice(7) : null,
      requestedDate: String(data.get('requestedDate') ?? ''),
      timePreference: String(data.get('timePreference') ?? 'ANY'),
      message: String(data.get('message') ?? ''),
      website: String(data.get('website') ?? ''),
    };

    setFailure(null);
    const parsed = bookingRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await api<BookingRequestResultDto>('/public/booking-requests', {
        method: 'POST',
        body: payload,
      });
      setResult(res);
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VALIDATION_ERROR' && error.details) {
        setErrors(Object.fromEntries(error.details.map((d) => [d.path.split('.')[0], d.message])));
      } else if (error instanceof ApiError && error.status === 429) {
        setFailure('Trop de demandes envoyées. Réessayez dans quelques minutes.');
      } else {
        setFailure('La demande n’a pas pu être envoyée. Vérifiez votre connexion, puis réessayez.');
      }
    } finally {
      setPending(false);
    }
  }

  if (result) {
    return (
      <div
        ref={resultRef}
        tabIndex={-1}
        role="status"
        className="rounded-[16px] border border-line/80 bg-white/60 px-6 py-8 text-center outline-none sm:px-10"
      >
        <p className="text-[11px] font-semibold tracking-[0.24em] text-gold-deep uppercase">
          Demande enregistrée
        </p>
        <p className="mt-3 font-display text-[1.8rem] leading-tight text-ink">
          Référence {result.reference}
        </p>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-cocoa">
          Ce n’est pas encore un rendez-vous confirmé : le salon revient vers vous pour fixer
          l’heure avec vous.
        </p>
        {result.whatsappUrl ? (
          <>
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-cocoa">
              Pour aller plus vite, envoyez le récapitulatif au salon sur WhatsApp.
            </p>
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${pillClasses('solid')} mt-5`}
            >
              <WhatsAppIcon className="text-lg" />
              Envoyer sur WhatsApp
            </a>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <Field
        name="firstName"
        label="Prénom"
        autoComplete="given-name"
        required
        error={errors.firstName}
      />
      <Field
        name="lastName"
        label="Nom (facultatif)"
        autoComplete="family-name"
        error={errors.lastName}
      />
      <Field
        name="phone"
        label="Téléphone (WhatsApp de préférence)"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        placeholder="07 00 00 00 00"
        error={errors.phone}
        className="sm:col-span-2"
      />
      <SelectField
        name="subject"
        label="Prestation souhaitée"
        defaultValue=""
        error={errors.serviceId ?? errors.familySlug}
        className="sm:col-span-2"
      >
        <option value="">Je ne sais pas encore</option>
        {groups.map((group) => (
          <optgroup key={group.slug} label={group.name}>
            <option value={`family:${group.slug}`}>{group.name} : à préciser</option>
            {group.services.map((service) => (
              <option key={service.id} value={`service:${service.id}`}>
                {service.name}
              </option>
            ))}
          </optgroup>
        ))}
      </SelectField>
      <Field
        name="requestedDate"
        label="Date souhaitée (facultatif)"
        type="date"
        // Bornes calculées dans le navigateur (jour du salon), au moment de choisir la date :
        // la page elle-même reste statique. L'API refait le contrôle.
        onFocus={(event) => {
          const today = salonClock(new Date(), timeZone).date;
          event.currentTarget.min = today;
          event.currentTarget.max = addDays(today, BOOKING_MAX_DAYS_AHEAD);
        }}
        error={errors.requestedDate}
      />
      <SelectField
        name="timePreference"
        label="Moment de la journée"
        defaultValue="ANY"
        error={errors.timePreference}
      >
        {TIME_PREFERENCES.map((value) => (
          <option key={value} value={value}>
            {TIME_PREFERENCE_LABELS[value]}
          </option>
        ))}
      </SelectField>
      <TextAreaField
        name="message"
        label="Message (facultatif)"
        maxLength={500}
        hint="Longueur, modèle, photo d’inspiration à envoyer sur WhatsApp…"
        error={errors.message}
        className="sm:col-span-2"
      />
      {/* Champ piège invisible pour les robots : une personne ne le voit ni ne le remplit. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Site web
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-4 sm:col-span-2">
        {failure ? <FormMessage>{failure}</FormMessage> : null}
        <p className="text-[13px] leading-snug text-muted">
          Ceci est une demande : le créneau vous sera confirmé par le salon. Vos coordonnées servent
          uniquement à vous recontacter au sujet de ce rendez-vous.
        </p>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className={`${pillClasses('solid')} justify-self-start disabled:cursor-wait disabled:opacity-70`}
        >
          {pending ? 'Envoi…' : 'Envoyer ma demande'}
        </button>
      </div>
    </form>
  );
}
