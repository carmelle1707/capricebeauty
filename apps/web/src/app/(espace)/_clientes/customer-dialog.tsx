'use client';

import type { CustomerCandidateDto, CustomerDetailDto } from '@caprice/types';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import {
  Button,
  CheckboxField,
  Field,
  FormMessage,
  SelectField,
  TextAreaField,
} from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatPhone } from '@/lib/format';
import { fullName, lastVisit, MONTHS } from './customer-format';

const REASON_LABELS: Record<CustomerCandidateDto['reason'], string> = {
  PHONE: 'même numéro',
  EMAIL: 'même e-mail',
  NAME: 'nom proche',
};

function initial(c?: CustomerDetailDto) {
  return {
    firstName: c?.firstName ?? '',
    lastName: c?.lastName ?? '',
    phone: c?.phoneE164 ? formatPhone(c.phoneE164) : '',
    whatsapp: c?.whatsappE164 ? formatPhone(c.whatsappE164) : '',
    email: c?.email ?? '',
    birthDay: c?.birthDay ? String(c.birthDay) : '',
    birthMonth: c?.birthMonth ? String(c.birthMonth) : '',
    notes: c?.notes ?? '',
    marketingConsent: c?.marketingConsent ?? false,
  };
}

/**
 * Création ou modification d'une fiche. Avant une création, les fiches qui se ressemblent
 * (même numéro, même e-mail, nom proche) sont proposées : la réception ouvre la bonne fiche
 * plutôt que d'en créer une deuxième.
 */
export function CustomerDialog({
  base,
  customer,
  onClose,
  onSaved,
}: {
  base: string;
  customer?: CustomerDetailDto;
  onClose: () => void;
  onSaved: (saved: CustomerDetailDto) => void;
}) {
  const [form, setForm] = useState(() => initial(customer));
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [candidates, setCandidates] = useState<CustomerCandidateDto[] | null>(null);
  const warning = useRef<HTMLHeadingElement>(null);
  // L'avertissement apparaît sous le formulaire : on l'amène à l'écran et on y place le focus.
  useEffect(() => {
    if (!candidates) return;
    warning.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    warning.current?.focus({ preventScroll: true });
  }, [candidates]);
  const set = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch });
    setCandidates(null);
  };

  async function submit(confirmed: boolean) {
    setPending(true);
    setError(null);
    try {
      if (!customer && !confirmed) {
        const params = new URLSearchParams();
        for (const key of ['firstName', 'lastName', 'phone', 'email'] as const) {
          if (form[key].trim()) params.set(key, form[key].trim());
        }
        const found = await api<CustomerCandidateDto[]>(`/customers/duplicates?${params}`);
        if (found.length > 0) {
          setCandidates(found);
          return;
        }
      }
      const body = {
        firstName: form.firstName,
        lastName: form.lastName || null,
        phone: form.phone || null,
        whatsapp: form.whatsapp || null,
        email: form.email || null,
        birthDay: form.birthDay ? Number(form.birthDay) : null,
        birthMonth: form.birthMonth ? Number(form.birthMonth) : null,
        notes: form.notes || null,
        marketingConsent: form.marketingConsent,
      };
      const saved = await api<CustomerDetailDto>(
        customer ? `/customers/${customer.id}` : '/customers',
        { method: customer ? 'PUT' : 'POST', body },
      );
      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Enregistrement impossible.'),
      );
    } finally {
      setPending(false);
    }
  }

  const samePhone = candidates?.some((c) => c.reason === 'PHONE') ?? false;

  return (
    <Dialog
      open
      title={customer ? 'Modifier la fiche' : 'Nouvelle cliente'}
      description={
        customer
          ? undefined
          : 'Le numéro sert à reconnaître la cliente : avec lui, les demandes du site et les rendez-vous se rattachent à cette fiche.'
      }
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(false);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Prénom"
            required
            autoComplete="off"
            value={form.firstName}
            onChange={(e) => set({ firstName: e.target.value })}
            error={error?.fieldError('firstName')}
          />
          <Field
            label="Nom (facultatif)"
            autoComplete="off"
            value={form.lastName}
            onChange={(e) => set({ lastName: e.target.value })}
            error={error?.fieldError('lastName')}
          />
          <Field
            label="Téléphone"
            type="tel"
            inputMode="tel"
            placeholder="07 00 00 00 00"
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value })}
            error={error?.fieldError('phone')}
            hint="Conseillé : sans numéro, les doublons sont plus difficiles à repérer."
          />
          <Field
            label="WhatsApp (si différent)"
            type="tel"
            inputMode="tel"
            value={form.whatsapp}
            onChange={(e) => set({ whatsapp: e.target.value })}
            error={error?.fieldError('whatsapp')}
          />
          <Field
            label="E-mail (facultatif)"
            type="email"
            autoComplete="off"
            className="sm:col-span-2"
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
            error={error?.fieldError('email')}
          />
          <SelectField
            label="Anniversaire : jour"
            value={form.birthDay}
            onChange={(e) => set({ birthDay: e.target.value })}
            error={error?.fieldError('birthDay')}
          >
            <option value="">—</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Mois"
            value={form.birthMonth}
            onChange={(e) => set({ birthMonth: e.target.value })}
            error={error?.fieldError('birthMonth')}
          >
            <option value="">—</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </SelectField>
        </div>

        <TextAreaField
          label="Notes internes (facultatif)"
          hint="Allergies, sensibilités, préférences. Jamais visibles par la cliente."
          maxLength={1000}
          value={form.notes}
          onChange={(e) => set({ notes: e.target.value })}
          error={error?.fieldError('notes')}
        />
        <CheckboxField
          label="Accepte de recevoir les nouveautés du salon"
          hint="À cocher seulement si la cliente l’a demandé."
          checked={form.marketingConsent}
          onChange={(e) => set({ marketingConsent: e.target.checked })}
        />

        {candidates ? (
          <section
            aria-labelledby="ressemblances"
            className="rounded-[3px] border border-gold/40 bg-sand/60 px-4 py-4"
          >
            <h3
              id="ressemblances"
              ref={warning}
              tabIndex={-1}
              className="text-[14.5px] font-semibold text-ink focus:outline-none"
            >
              {samePhone ? 'Ce numéro a déjà une fiche' : 'Des fiches se ressemblent'}
            </h3>
            <p className="mt-0.5 text-[13px] text-cocoa">
              {samePhone
                ? 'Ouvrez la fiche existante plutôt que d’en créer une deuxième.'
                : 'Vérifiez qu’il ne s’agit pas de la même cliente avant de créer la fiche.'}
            </p>
            <ul className="mt-3 divide-y divide-line/70">
              {candidates.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 text-[14px]">
                    <p className="font-medium text-ink">
                      {fullName(c)}{' '}
                      <span className="font-normal text-muted">· {REASON_LABELS[c.reason]}</span>
                    </p>
                    <p className="text-[13px] text-cocoa">
                      {c.phoneE164 ? `${formatPhone(c.phoneE164)} · ` : ''}
                      {lastVisit(c)}
                    </p>
                  </div>
                  <Link
                    href={`${base}/${c.id}`}
                    className="text-[14px] font-semibold text-ink underline-offset-4 hover:underline"
                  >
                    Ouvrir la fiche
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Annuler
          </Button>
          {candidates && !samePhone ? (
            <Button type="button" pending={pending} onClick={() => void submit(true)}>
              Créer quand même
            </Button>
          ) : (
            <Button type="submit" pending={pending} disabled={samePhone}>
              {customer ? 'Enregistrer' : 'Créer la fiche'}
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
