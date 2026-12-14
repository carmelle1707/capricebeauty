'use client';

import type { CustomerDetailDto, CustomerListDto } from '@caprice/types';
import { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, Field, FormMessage, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatPhone } from '@/lib/format';
import { fullName, lastVisit } from './customer-format';

/**
 * Fusion d'un doublon dans la fiche affichée. On cherche la fiche en double, on la choisit, on
 * donne un motif. L'opération est définitive : l'historique passe sur la fiche affichée.
 */
export function MergeDialog({
  target,
  onClose,
  onMerged,
}: {
  target: CustomerDetailDto;
  onClose: () => void;
  onMerged: (merged: CustomerDetailDto) => void;
}) {
  const [query, setQuery] = useState(target.firstName);
  const [results, setResults] = useState<CustomerListDto['data'] | null>(null);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const q = query.trim();
    const timer = setTimeout(() => {
      if (!q) {
        setResults([]);
        return;
      }
      api<CustomerListDto>(`/customers?q=${encodeURIComponent(q)}`)
        .then((list) => setResults(list.data.filter((c) => c.id !== target.id)))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query, target.id]);

  const source = results?.find((c) => c.id === sourceId) ?? null;

  async function submit() {
    if (!sourceId) return;
    setPending(true);
    setError(null);
    try {
      onMerged(
        await api<CustomerDetailDto>(`/customers/${target.id}/merge`, {
          method: 'POST',
          body: { sourceId, reason },
        }),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Fusion impossible.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title="Fusionner un doublon"
      description={`La fiche choisie disparaît de la liste : ses rendez-vous, tickets, paiements et commandes passent sur la fiche de ${fullName(target)}, qui reprend aussi les coordonnées qui lui manquent. C’est définitif.`}
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field
          label="Chercher la fiche en double"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSourceId(null);
          }}
        />

        <fieldset>
          <legend className="text-sm font-medium text-ink">Fiche en double</legend>
          {results === null ? (
            <p className="mt-2 text-[14px] text-muted" aria-busy="true">
              Recherche…
            </p>
          ) : results.length === 0 ? (
            <p className="mt-2 text-[14px] text-muted">Aucune autre fiche ne correspond.</p>
          ) : (
            <ul className="mt-2 max-h-64 divide-y divide-line/70 overflow-y-auto rounded-[3px] border border-line">
              {results.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-sand/40">
                    <input
                      type="radio"
                      name="source"
                      className="mt-1 size-4 accent-ink"
                      checked={sourceId === c.id}
                      onChange={() => setSourceId(c.id)}
                    />
                    <span className="min-w-0 text-[14px]">
                      <span className="block font-medium text-ink">{fullName(c)}</span>
                      <span className="block text-[13px] text-cocoa">
                        {c.phoneE164 ? `${formatPhone(c.phoneE164)} · ` : 'Sans numéro · '}
                        {lastVisit(c)}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {error?.fieldError('sourceId') ? (
            <p className="mt-1.5 text-[13px] text-danger">{error.fieldError('sourceId')}</p>
          ) : null}
        </fieldset>

        {source ? (
          <p className="text-[14px] text-cocoa">
            <span className="font-semibold text-ink">{fullName(source)}</span> sera absorbée par{' '}
            <span className="font-semibold text-ink">{fullName(target)}</span>.
          </p>
        ) : null}

        <TextAreaField
          label="Motif"
          required
          maxLength={300}
          placeholder="Ex. même cliente, inscrite deux fois"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={error?.fieldError('reason')}
        />

        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" variant="danger" pending={pending} disabled={!sourceId}>
            Fusionner
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
