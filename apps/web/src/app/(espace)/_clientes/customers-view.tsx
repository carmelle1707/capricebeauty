'use client';

import type { CustomerListDto, CustomerSummaryDto } from '@caprice/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, Field, FormMessage } from '@/components/ui/form';
import { formatPhone } from '@/lib/format';
import { useApiResource } from '@/lib/use-api-resource';
import { CustomerDialog } from './customer-dialog';
import { lastVisit } from './customer-format';

/**
 * Fiches clientes : recherche par nom, e-mail ou numéro, puis accès à la fiche et à son
 * historique. Sans recherche, les fiches les plus récentes.
 */
export function CustomersView({ base }: { base: string }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const list = useApiResource<CustomerListDto>(
    debounced ? `/customers?q=${encodeURIComponent(debounced)}` : '/customers',
  );
  const rows = list.data?.data ?? null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.4rem] leading-tight text-ink">Clientes</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">
            Une fiche par cliente, retrouvée par son numéro. Les demandes du site, les commandes et
            les rendez-vous s’y rattachent d’eux-mêmes.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>Nouvelle cliente</Button>
      </div>

      <div className="mt-8 max-w-md">
        <Field
          label="Rechercher"
          type="search"
          placeholder="Prénom, nom, e-mail ou numéro"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          hint="À partir de 4 chiffres, la recherche porte aussi sur le téléphone."
        />
      </div>

      <div className="mt-6">
        {list.error ? <FormMessage>{list.error}</FormMessage> : null}
        {rows === null && !list.error ? (
          <p className="text-sm text-muted" aria-busy="true">
            Chargement des fiches…
          </p>
        ) : null}
        {rows?.length === 0 ? (
          <p className="rounded-[12px] border border-line/80 bg-white/60 px-5 py-6 text-[15px] text-cocoa">
            {debounced
              ? `Aucune fiche ne correspond à « ${debounced} ».`
              : 'Aucune fiche pour le moment. Elles se créent avec les demandes du site, les commandes et les rendez-vous, ou ici.'}
          </p>
        ) : null}
      </div>

      {rows && rows.length > 0 ? (
        <>
          <p className="sr-only" aria-live="polite">
            {rows.length} fiche{rows.length > 1 ? 's' : ''}
          </p>
          <ul className="divide-y divide-line/70 rounded-[16px] border border-line/80 bg-white/70">
            {rows.map((c) => (
              <CustomerRow key={c.id} customer={c} href={`${base}/${c.id}`} />
            ))}
          </ul>
          {list.data?.truncated ? (
            <p className="mt-3 text-[13px] text-muted">
              Seules les 50 premières fiches sont affichées : précisez la recherche.
            </p>
          ) : null}
        </>
      ) : null}

      {creating ? (
        <CustomerDialog
          base={base}
          onClose={() => setCreating(false)}
          onSaved={(saved) => {
            setCreating(false);
            router.push(`${base}/${saved.id}`);
          }}
        />
      ) : null}
    </div>
  );
}

function CustomerRow({ customer: c, href }: { customer: CustomerSummaryDto; href: string }) {
  const name = [c.firstName, c.lastName].filter(Boolean).join(' ');
  return (
    <li className="relative grid gap-x-6 gap-y-1 px-5 py-4 hover:bg-sand/40 sm:px-6 md:grid-cols-[1fr_11rem_13rem] md:items-center">
      <div className="min-w-0">
        <Link
          href={href}
          className="text-[15.5px] font-medium text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ink"
        >
          {name}
        </Link>
        {c.email ? <p className="truncate text-[13px] text-muted">{c.email}</p> : null}
      </div>
      <p className="text-[14px] text-cocoa tabular-nums">
        {c.phoneE164 ? formatPhone(c.phoneE164) : <span className="text-muted">Sans numéro</span>}
      </p>
      <p className="text-[14px] text-cocoa">{lastVisit(c)}</p>
    </li>
  );
}
