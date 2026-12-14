'use client';

import type { PaymentMethodDto, TodayAppointmentDto } from '@caprice/types';
import { useState } from 'react';
import { Button } from '@/components/ui/form';
import { formatFcfa } from '@/lib/service-format';
import { PaymentDialog } from '../_caisse/payment-dialogs';
import { SaleDialog } from '../_caisse/sale-dialog';

const CAN_DEPOSIT = ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'];
const CAN_CHECKOUT = ['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'];

/** Acompte avant la prestation, passage en caisse une fois la cliente arrivée. */
export function MoneyActions({
  appointment,
  methods,
  owner,
  onChanged,
}: {
  appointment: TodayAppointmentDto;
  methods: PaymentMethodDto[];
  owner: boolean;
  onChanged: (message: string) => void;
}) {
  const [open, setOpen] = useState<'deposit' | 'checkout' | null>(null);
  if (appointment.sale) return null;
  const deposit = CAN_DEPOSIT.includes(appointment.status);
  const checkout = CAN_CHECKOUT.includes(appointment.status);
  if (!deposit && !checkout) return null;
  const name = [appointment.customer.firstName, appointment.customer.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {checkout ? (
        <Button
          variant={appointment.status === 'COMPLETED' ? 'primary' : 'quiet'}
          className={appointment.status === 'COMPLETED' ? '!h-9 !px-4' : ''}
          onClick={() => setOpen('checkout')}
          aria-label={`Encaisser : ${appointment.reference}`}
        >
          Encaisser
        </Button>
      ) : null}
      {deposit ? (
        <Button
          variant="quiet"
          onClick={() => setOpen('deposit')}
          aria-label={`Acompte : ${appointment.reference}`}
        >
          Acompte
        </Button>
      ) : null}

      {open === 'deposit' ? (
        <PaymentDialog
          kind="DEPOSIT"
          target={appointment.id}
          title="Enregistrer un acompte"
          description={`${appointment.reference} · ${name}. L’acompte sera déduit du ticket.`}
          suggested={null}
          methods={methods}
          owner={owner}
          onClose={() => setOpen(null)}
          onDone={(p) => {
            setOpen(null);
            onChanged(`Acompte de ${formatFcfa(p.amount)} enregistré pour ${name}.`);
          }}
        />
      ) : null}
      {open === 'checkout' ? (
        <SaleDialog
          appointment={appointment}
          methods={methods}
          owner={owner}
          onClose={() => setOpen(null)}
          onCreated={(sale) => {
            setOpen(null);
            onChanged(`Ticket ${sale.number} enregistré pour ${name} : ${formatFcfa(sale.total)}.`);
          }}
        />
      ) : null}
    </>
  );
}
