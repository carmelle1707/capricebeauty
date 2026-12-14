'use client';

import type { CashClosureDto, CashDayDto } from '@caprice/types';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, FormMessage, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { SALON_TIMEZONE } from '@/lib/format';
import { formatFcfa } from '@/lib/service-format';
import { AmountField, toAmount } from './payment-dialogs';

const time = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: SALON_TIMEZONE,
});

const signed = (n: number) =>
  n > 0 ? `+ ${formatFcfa(n)}` : n < 0 ? `− ${formatFcfa(-n)}` : '0 FCFA';

/** Bandeau d'une journée clôturée : comptage, écart et explication. */
export function ClosureSummary({ closure }: { closure: CashClosureDto }) {
  const gap = closure.difference;
  return (
    <section
      aria-label="Clôture de la journée"
      className="rounded-[16px] border border-line/80 bg-sand/50 px-5 py-4 sm:px-6"
    >
      <p className="text-[14.5px] font-medium text-ink">
        Caisse clôturée à {time.format(new Date(closure.closedAt))} par {closure.closedBy}
      </p>
      <p className="mt-0.5 text-[13px] text-cocoa">
        Plus aucune saisie d’argent n’est possible à cette date.
      </p>
      {gap !== null ? (
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-4">
          <div>
            <dt className="text-muted">Fond de caisse</dt>
            <dd className="font-semibold text-ink tabular-nums">
              {formatFcfa(closure.openingFloat ?? 0)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Espèces attendues</dt>
            <dd className="font-semibold text-ink tabular-nums">
              {formatFcfa(closure.expectedCash ?? 0)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Espèces comptées</dt>
            <dd className="font-semibold text-ink tabular-nums">
              {formatFcfa(closure.countedCash ?? 0)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Écart</dt>
            <dd
              className={`font-semibold tabular-nums ${gap === 0 ? 'text-success' : 'text-danger'}`}
            >
              {gap === 0 ? 'Aucun' : signed(gap)}
            </dd>
          </div>
        </dl>
      ) : null}
      {closure.note ? (
        <p className="mt-2 text-[13px] text-cocoa">Explication : {closure.note}</p>
      ) : null}
    </section>
  );
}

/**
 * Clôture : la personne saisit le fond de caisse du matin et les espèces comptées ; l'attendu
 * (fond + espèces reçues − espèces rendues) et l'écart se calculent sous ses yeux. L'API refait
 * le calcul et exige une explication si l'écart n'est pas nul.
 */
export function CloseDayDialog({
  day,
  onClose,
  onDone,
}: {
  day: CashDayDto;
  onClose: () => void;
  onDone: (day: CashDayDto) => void;
}) {
  const [float, setFloat] = useState('0');
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  const floatValue = toAmount(float) || 0;
  const expected = floatValue + day.cashNet;
  const countedValue = toAmount(counted);
  const gap = Number.isNaN(countedValue) ? null : countedValue - expected;

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const result = await api<CashDayDto>('/cash-closures', {
        method: 'POST',
        body: {
          date: day.date,
          openingFloat: floatValue,
          countedCash: countedValue,
          note: note || null,
        },
      });
      onDone(result);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Clôture impossible.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title="Clôturer la journée"
      description="Comptez les espèces du tiroir. Après la clôture, plus aucun encaissement, remboursement ni annulation n’est possible à cette date."
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <AmountField
            label="Fond de caisse du matin (FCFA)"
            value={float}
            onChange={setFloat}
            hint="La monnaie laissée dans le tiroir au début de la journée."
            error={error?.fieldError('openingFloat')}
          />
          <AmountField
            label="Espèces comptées (FCFA)"
            value={counted}
            onChange={setCounted}
            error={error?.fieldError('countedCash')}
          />
        </div>

        <dl className="rounded-[3px] bg-sand/60 px-4 py-4 text-[14px]">
          <div className="flex justify-between gap-3 text-cocoa">
            <dt>Fond de caisse</dt>
            <dd className="tabular-nums">{formatFcfa(floatValue)}</dd>
          </div>
          <div className="mt-1 flex justify-between gap-3 text-cocoa">
            <dt>Espèces du jour (reçues − rendues)</dt>
            <dd className="tabular-nums">{signed(day.cashNet)}</dd>
          </div>
          <div className="mt-2 flex justify-between gap-3 border-t border-line pt-2 font-semibold text-ink">
            <dt>Espèces attendues</dt>
            <dd className="tabular-nums">{formatFcfa(expected)}</dd>
          </div>
          {gap !== null ? (
            <div
              className={`mt-1 flex justify-between gap-3 font-semibold ${gap === 0 ? 'text-success' : 'text-danger'}`}
              aria-live="polite"
            >
              <dt>Écart</dt>
              <dd className="tabular-nums">{gap === 0 ? 'Aucun' : signed(gap)}</dd>
            </div>
          ) : null}
        </dl>
        <p className="text-[13px] leading-relaxed text-muted">
          Le mobile money, la carte et les virements ne se comptent pas : ils restent visibles dans
          les totaux de la journée.
        </p>

        <TextAreaField
          label={gap ? 'Explication de l’écart' : 'Note (facultatif)'}
          required={!!gap}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={error?.fieldError('note')}
        />
        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Retour
          </Button>
          <Button type="submit" pending={pending} disabled={gap === null}>
            Clôturer
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
