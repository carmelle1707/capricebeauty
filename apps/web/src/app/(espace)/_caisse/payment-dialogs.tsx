'use client';

import type { PaymentDto, PaymentMethodDto } from '@caprice/types';
import Link from 'next/link';
import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, Field, FormMessage, SelectField, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatFcfa } from '@/lib/service-format';
import { useApiResource } from '@/lib/use-api-resource';

/** Moyens de paiement saisis par la direction ; la caisse ne propose que les actifs. */
export function usePaymentMethods() {
  const resource = useApiResource<PaymentMethodDto[]>('/payment-methods');
  return { ...resource, active: (resource.data ?? []).filter((m) => m.isActive) };
}

export const toAmount = (value: string) =>
  value.trim() === '' ? Number.NaN : Number(value.replace(/\s/g, ''));

const asError = (err: unknown, fallback: string) =>
  err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', fallback);

/** Rien à proposer tant que la direction n'a pas saisi ses moyens de paiement. */
export function NoMethods({ owner }: { owner: boolean }) {
  return (
    <FormMessage tone="info">
      Aucun moyen de paiement n’est enregistré.{' '}
      {owner ? (
        <Link
          href="/direction/parametres#moyens-paiement"
          className="font-medium underline underline-offset-4"
        >
          Les ajouter dans Paramètres
        </Link>
      ) : (
        'La direction les ajoute dans ses Paramètres.'
      )}
    </FormMessage>
  );
}

/** Moyen de paiement et référence de transaction (mobile money, carte, virement). */
export function MethodFields({
  methods,
  methodId,
  reference,
  onChange,
  error,
  prefix = '',
}: {
  methods: PaymentMethodDto[];
  methodId: string;
  reference: string;
  onChange: (next: { methodId: string; reference: string }) => void;
  error: ApiError | null;
  prefix?: string;
}) {
  const method = methods.find((m) => m.id === methodId);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField
        label="Moyen de paiement"
        value={methodId}
        onChange={(e) => onChange({ methodId: e.target.value, reference })}
        error={error?.fieldError(`${prefix}methodId`)}
      >
        {methods.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </SelectField>
      {method && method.type !== 'CASH' ? (
        <Field
          label="Référence (facultatif)"
          placeholder="N° de transaction"
          maxLength={80}
          value={reference}
          onChange={(e) => onChange({ methodId, reference: e.target.value })}
          error={error?.fieldError(`${prefix}externalReference`)}
        />
      ) : null}
    </div>
  );
}

export function AmountField({
  label,
  value,
  onChange,
  error,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
}) {
  return (
    <Field
      label={label}
      type="number"
      inputMode="numeric"
      min={1}
      step={1}
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      hint={hint}
      error={error}
    />
  );
}

/** Encaissement d'un reste à payer, ou acompte sur un rendez-vous. */
export function PaymentDialog({
  kind,
  target,
  title,
  description,
  suggested,
  methods,
  owner,
  onClose,
  onDone,
}: {
  /** ORDER : encaissement sur une commande du site. */
  kind: 'PAYMENT' | 'DEPOSIT' | 'ORDER';
  target: string;
  title: string;
  description: string;
  suggested: number | null;
  methods: PaymentMethodDto[];
  owner: boolean;
  onClose: () => void;
  onDone: (payment: PaymentDto) => void;
}) {
  const [method, setMethod] = useState({ methodId: methods[0]?.id ?? '', reference: '' });
  const [amount, setAmount] = useState(suggested ? String(suggested) : '');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const common = {
        methodId: method.methodId,
        amount: toAmount(amount),
        externalReference: method.reference || null,
      };
      const payment =
        kind === 'ORDER'
          ? await api<PaymentDto>(`/orders/${target}/payments`, { method: 'POST', body: common })
          : await api<PaymentDto>('/payments', {
              method: 'POST',
              body: {
                kind,
                ...(kind === 'PAYMENT' ? { saleId: target } : { appointmentId: target }),
                ...common,
              },
            });
      onDone(payment);
    } catch (err) {
      setError(asError(err, 'Encaissement impossible.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open title={title} description={description} onClose={onClose}>
      {methods.length === 0 ? (
        <NoMethods owner={owner} />
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <AmountField
            label="Montant (FCFA)"
            value={amount}
            onChange={setAmount}
            hint={suggested ? `Reste à payer : ${formatFcfa(suggested)}.` : undefined}
            error={error?.fieldError('amount')}
          />
          <MethodFields
            methods={methods}
            methodId={method.methodId}
            reference={method.reference}
            onChange={setMethod}
            error={error}
          />
          {error && !error.fieldError('amount') && !error.fieldError('methodId') ? (
            <FormMessage>{error.message}</FormMessage>
          ) : null}
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="quiet" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" pending={pending}>
              {kind === 'DEPOSIT' ? 'Enregistrer l’acompte' : 'Encaisser'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

/** Remboursement d'un encaissement ou d'un acompte (direction), avec motif. */
export function RefundDialog({
  payment,
  methods,
  onClose,
  onDone,
}: {
  payment: PaymentDto;
  methods: PaymentMethodDto[];
  onClose: () => void;
  onDone: () => void;
}) {
  const initial = methods.some((m) => m.id === payment.method.id)
    ? payment.method.id
    : (methods[0]?.id ?? '');
  const [method, setMethod] = useState({ methodId: initial, reference: '' });
  const [amount, setAmount] = useState(String(payment.refundable));
  const [reason, setReason] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      await api(`/payments/${payment.id}/refunds`, {
        method: 'POST',
        body: { amount: toAmount(amount), methodId: method.methodId, reason },
      });
      onDone();
    } catch (err) {
      setError(asError(err, 'Remboursement impossible.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title="Rembourser"
      description={`${payment.number} · ${formatFcfa(payment.amount)} reçus. L’argent rendu est déduit du chiffre d’affaires, le motif est conservé.`}
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <AmountField
          label="Montant rendu (FCFA)"
          value={amount}
          onChange={setAmount}
          hint={`Au plus ${formatFcfa(payment.refundable)}.`}
          error={error?.fieldError('amount')}
        />
        <MethodFields
          methods={methods}
          methodId={method.methodId}
          reference={method.reference}
          onChange={setMethod}
          error={error}
        />
        <TextAreaField
          label="Motif"
          required
          minLength={3}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={error?.fieldError('reason')}
        />
        {error && !error.details?.length ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Retour
          </Button>
          <Button type="submit" variant="danger" pending={pending}>
            Rembourser
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Annulation d'un paiement ou d'un ticket : motif obligatoire, conservé dans l'historique. */
export function ReasonDialog({
  title,
  description,
  confirmLabel,
  path,
  onClose,
  onDone,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  path: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      await api(path, { method: 'POST', body: { reason } });
      onDone();
    } catch (err) {
      setError(asError(err, 'Annulation impossible.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open title={title} description={description} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <TextAreaField
          label="Motif"
          required
          minLength={3}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={error?.fieldError('reason')}
        />
        {error && !error.fieldError('reason') ? <FormMessage>{error.message}</FormMessage> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="quiet" onClick={onClose}>
            Retour
          </Button>
          <Button type="submit" variant="danger" pending={pending}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
