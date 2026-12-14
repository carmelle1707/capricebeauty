'use client';

import {
  PAYMENT_METHOD_TYPE_LABELS,
  type PaymentMethodDto,
  type PaymentMethodType,
} from '@caprice/types';
import { PAYMENT_METHOD_TYPES } from '@caprice/validation';
import { useState } from 'react';
import { Button, Field, FormMessage, SelectField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { useApiResource } from '@/lib/use-api-resource';

/**
 * Moyens de paiement acceptés au salon (espèces, Wave, Orange Money…) : rien n'est prédéfini,
 * la direction saisit ceux qu'elle accepte. Un moyen retiré reste dans l'historique.
 */
export function PaymentMethodsEditor() {
  const methods = useApiResource<PaymentMethodDto[]>('/payment-methods');
  const [label, setLabel] = useState('');
  const [type, setType] = useState<PaymentMethodType>('CASH');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function add() {
    setPending('add');
    setError(null);
    try {
      await api('/payment-methods', {
        method: 'POST',
        body: { label, type, position: methods.data?.length ?? 0 },
      });
      setLabel('');
      await methods.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Ajout impossible.'));
    } finally {
      setPending(null);
    }
  }

  async function toggle(m: PaymentMethodDto) {
    setPending(m.id);
    setError(null);
    try {
      await api(`/payment-methods/${m.id}`, {
        method: 'PUT',
        body: { label: m.label, type: m.type, position: m.position, isActive: !m.isActive },
      });
      await methods.reload();
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Modification impossible.'),
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <section
      id="moyens-paiement"
      aria-labelledby="moyens-paiement-titre"
      className="grid scroll-mt-28 gap-6 border-t border-line py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12"
    >
      <div>
        <h2
          id="moyens-paiement-titre"
          className="font-display text-[1.65rem] leading-tight text-ink"
        >
          Moyens de paiement
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Ceux que le salon accepte, proposés à la caisse. Un moyen retiré n’est plus proposé mais
          reste dans l’historique des paiements.
        </p>
      </div>
      <div className="max-w-xl space-y-5">
        {methods.error ? <FormMessage>{methods.error}</FormMessage> : null}
        {methods.data && methods.data.length === 0 ? (
          <p className="text-[14px] text-cocoa">
            Aucun moyen de paiement : la caisse ne peut rien encaisser tant que vous n’en avez pas
            ajouté.
          </p>
        ) : null}
        {methods.data && methods.data.length > 0 ? (
          <ul className="divide-y divide-line/70 border-y border-line/70">
            {methods.data.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4 py-3">
                <span className={m.isActive ? '' : 'text-muted line-through'}>
                  <span className="text-[15px] font-medium text-ink">{m.label}</span>
                  <span className="ml-2 text-[13px] text-muted">
                    {PAYMENT_METHOD_TYPE_LABELS[m.type]}
                  </span>
                </span>
                <Button
                  variant={m.isActive ? 'danger-quiet' : 'quiet'}
                  pending={pending === m.id}
                  onClick={() => void toggle(m)}
                  aria-label={`${m.isActive ? 'Retirer' : 'Rétablir'} ${m.label}`}
                >
                  {m.isActive ? 'Retirer' : 'Rétablir'}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <form
          className="grid gap-4 sm:grid-cols-[1fr_11rem_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <Field
            label="Nom affiché"
            placeholder="Ex. Wave"
            required
            maxLength={40}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            error={error?.fieldError('label')}
          />
          <SelectField
            label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as PaymentMethodType)}
            error={error?.fieldError('type')}
          >
            {PAYMENT_METHOD_TYPES.map((t) => (
              <option key={t} value={t}>
                {PAYMENT_METHOD_TYPE_LABELS[t]}
              </option>
            ))}
          </SelectField>
          <Button type="submit" pending={pending === 'add'}>
            Ajouter
          </Button>
        </form>
        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
      </div>
    </section>
  );
}
