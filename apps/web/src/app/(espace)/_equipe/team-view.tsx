'use client';

import {
  canManageUser,
  hasPermission,
  type PasswordResetIssued,
  ROLE_LABELS,
  type SessionUser,
  type UserAction,
  type UserSummary,
} from '@caprice/types';
import { createStaffUserSchema, reasonSchema } from '@caprice/validation';
import { type FormEvent, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button, Field, FormMessage, TextAreaField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, formatPhone } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useApiResource } from '@/lib/use-api-resource';
import { ActivationLinkPanel } from './activation-link';

type ReasonAction = Extract<UserAction, 'disable' | 'enable' | 'revoke-sessions'>;

type DialogState =
  | { kind: 'create' }
  | { kind: 'link'; issued: PasswordResetIssued; person: UserSummary }
  | { kind: 'reason'; action: ReasonAction; target: UserSummary }
  | null;

const REASON_COPY: Record<ReasonAction, { title: string; confirm: string; explain: string }> = {
  disable: {
    title: 'Désactiver le compte',
    confirm: 'Désactiver',
    explain:
      'La personne est déconnectée immédiatement de tous ses appareils et ne peut plus se connecter. Son historique est conservé.',
  },
  enable: {
    title: 'Réactiver le compte',
    confirm: 'Réactiver',
    explain: 'La personne pourra de nouveau se connecter avec son mot de passe.',
  },
  'revoke-sessions': {
    title: 'Déconnecter tous les appareils',
    confirm: 'Déconnecter',
    explain:
      'À utiliser si un téléphone est perdu ou partagé. Le compte reste actif : la personne devra simplement se reconnecter.',
  },
};

const REASON_PATH: Record<ReasonAction, string> = {
  disable: 'disable',
  enable: 'enable',
  'revoke-sessions': 'sessions/revoke',
};

function statusOf(user: UserSummary): { label: string; tone: string } {
  if (!user.isActive) return { label: 'Désactivé', tone: 'text-danger' };
  if (user.mustChangePassword) {
    return user.lastLoginAt
      ? { label: 'Mot de passe à changer', tone: 'text-gold-deep' }
      : { label: 'En attente d’activation', tone: 'text-gold-deep' };
  }
  return { label: 'Actif', tone: 'text-success' };
}

export function TeamView({ title, intro }: { title: string; intro: string }) {
  const { state } = useSession();
  const users = useApiResource<UserSummary[]>('/users');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (state.status !== 'authenticated') return null;
  const actor = state.user;
  const canCreate = hasPermission(actor.role, 'users:manage-staff');

  async function issueLink(target: UserSummary) {
    setBusyId(target.id);
    setActionError(null);
    try {
      const issued = await api<PasswordResetIssued>(`/users/${target.id}/reset-password`, {
        method: 'POST',
      });
      setDialog({ kind: 'link', issued, person: target });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Action impossible.');
    } finally {
      setBusyId(null);
    }
  }

  const close = () => setDialog(null);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.4rem] leading-tight text-ink">{title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cocoa">{intro}</p>
        </div>
        {canCreate ? (
          <Button onClick={() => setDialog({ kind: 'create' })}>
            Ajouter un compte de réception
          </Button>
        ) : null}
      </div>

      <div className="mt-8 space-y-4">
        {notice ? <FormMessage tone="success">{notice}</FormMessage> : null}
        {actionError ? <FormMessage>{actionError}</FormMessage> : null}
        {users.error ? <FormMessage>{users.error}</FormMessage> : null}
      </div>

      {users.data === null && !users.error ? (
        <p className="mt-10 text-sm text-muted" aria-busy="true">
          Chargement des comptes…
        </p>
      ) : null}

      {users.data ? (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {users.data.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              actor={actor}
              busy={busyId === user.id}
              onIssueLink={() => void issueLink(user)}
              onReasonAction={(action) => setDialog({ kind: 'reason', action, target: user })}
            />
          ))}
        </ul>
      ) : null}

      {users.data && !users.data.some((u) => u.role === 'RECEPTIONIST') ? (
        <p className="mt-6 text-sm text-muted">
          Aucun compte de réception pour l’instant.
          {canCreate ? ' Ajoutez-en un pour permettre à la réceptionniste de se connecter.' : ''}
        </p>
      ) : null}

      <Dialog
        open={dialog?.kind === 'create'}
        title="Nouveau compte de réception"
        description="La personne recevra un lien pour choisir elle-même son mot de passe. Personne d’autre ne le connaîtra."
        onClose={close}
      >
        <CreateStaffForm
          onCancel={close}
          onCreated={(person, issued) => {
            void users.reload();
            setNotice(null);
            setDialog({ kind: 'link', issued, person });
          }}
        />
      </Dialog>

      <Dialog open={dialog?.kind === 'link'} title="Lien à transmettre" onClose={close}>
        {dialog?.kind === 'link' ? (
          <ActivationLinkPanel issued={dialog.issued} person={dialog.person} onDone={close} />
        ) : null}
      </Dialog>

      <Dialog
        open={dialog?.kind === 'reason'}
        title={dialog?.kind === 'reason' ? REASON_COPY[dialog.action].title : ''}
        description={
          dialog?.kind === 'reason' ? (
            <>
              <strong className="font-semibold text-ink">{dialog.target.displayName}</strong> ·{' '}
              {REASON_COPY[dialog.action].explain}
            </>
          ) : null
        }
        onClose={close}
      >
        {dialog?.kind === 'reason' ? (
          <ReasonForm
            action={dialog.action}
            target={dialog.target}
            onCancel={close}
            onDone={(updated, message) => {
              if (updated && users.data) {
                users.setData(users.data.map((u) => (u.id === updated.id ? updated : u)));
              }
              setNotice(message);
              close();
            }}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function UserRow({
  user,
  actor,
  busy,
  onIssueLink,
  onReasonAction,
}: {
  user: UserSummary;
  actor: SessionUser;
  busy: boolean;
  onIssueLink: () => void;
  onReasonAction: (action: ReasonAction) => void;
}) {
  const status = statusOf(user);
  const can = (action: UserAction) => canManageUser(actor, user, action);
  const isSelf = user.id === actor.id;
  // Actions proposées : celles que l'API acceptera (même règle partagée), selon l'état du compte.
  const actions = {
    issueLink: user.isActive && can('reset-password'),
    revoke: user.isActive && can('revoke-sessions'),
    disable: user.isActive && can('disable'),
    enable: !user.isActive && can('enable'),
  };

  return (
    <li className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[15px] font-semibold text-ink">{user.displayName}</span>
          <span className="text-xs font-semibold tracking-[0.1em] text-muted uppercase">
            {ROLE_LABELS[user.role]}
          </span>
          <span className={`text-[13px] font-medium ${status.tone}`}>{status.label}</span>
          {isSelf ? <span className="text-[13px] text-muted">(vous)</span> : null}
        </p>
        <p className="mt-1 text-[13px] break-all text-muted">
          {user.email}
          {user.phone ? ` · ${formatPhone(user.phone)}` : ''}
        </p>
        <p className="mt-0.5 text-[13px] text-muted">
          {user.lastLoginAt
            ? `Dernière connexion le ${formatDateTime(user.lastLoginAt)}`
            : 'Jamais connecté'}
        </p>
      </div>

      {actions.issueLink || actions.revoke || actions.disable || actions.enable ? (
        <div
          role="group"
          aria-label={`Actions pour ${user.displayName}`}
          className="-ml-3 flex flex-wrap gap-x-1 sm:ml-0 sm:justify-end"
        >
          {actions.issueLink ? (
            <Button variant="quiet" pending={busy} onClick={onIssueLink}>
              {user.mustChangePassword && !user.lastLoginAt
                ? 'Nouveau lien d’activation'
                : 'Réinitialiser le mot de passe'}
            </Button>
          ) : null}
          {actions.revoke ? (
            <Button variant="quiet" onClick={() => onReasonAction('revoke-sessions')}>
              Déconnecter les appareils
            </Button>
          ) : null}
          {actions.disable ? (
            <Button variant="danger-quiet" onClick={() => onReasonAction('disable')}>
              Désactiver
            </Button>
          ) : null}
          {actions.enable ? (
            <Button variant="quiet" onClick={() => onReasonAction('enable')}>
              Réactiver
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function CreateStaffForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (person: UserSummary, issued: PasswordResetIssued) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const phone = String(data.get('phone') ?? '').trim();
    const parsed = createStaffUserSchema.safeParse({
      email: data.get('email'),
      displayName: data.get('displayName'),
      ...(phone ? { phone } : {}),
      role: 'RECEPTIONIST',
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setError(null);
    setPending(true);
    try {
      const result = await api<{ user: UserSummary; passwordSetup: PasswordResetIssued }>(
        '/users',
        { method: 'POST', body: parsed.data },
      );
      onCreated(result.user, result.passwordSetup);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
        setErrors({ email: err.message });
      } else {
        setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <Field
        label="Nom affiché"
        name="displayName"
        autoComplete="off"
        required
        error={errors.displayName}
      />
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="off"
        required
        hint="Elle servira d’identifiant de connexion."
        error={errors.email}
      />
      <Field
        label="Téléphone WhatsApp (facultatif)"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        hint="Permet d’envoyer le lien d’activation par WhatsApp."
        error={errors.phone}
      />
      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" pending={pending}>
          {pending ? 'Création…' : 'Créer le compte'}
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}

function ReasonForm({
  action,
  target,
  onCancel,
  onDone,
}: {
  action: ReasonAction;
  target: UserSummary;
  onCancel: () => void;
  onDone: (updated: UserSummary | null, message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | undefined>();
  const copy = REASON_COPY[action];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = reasonSchema.safeParse({
      reason: new FormData(event.currentTarget).get('reason'),
    });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message);
      return;
    }
    setReasonError(undefined);
    setError(null);
    setPending(true);
    try {
      const result = await api<UserSummary | { sessionsRevoked: number }>(
        `/users/${target.id}/${REASON_PATH[action]}`,
        { method: 'POST', body: parsed.data },
      );
      if ('sessionsRevoked' in result) {
        const n = result.sessionsRevoked;
        onDone(
          null,
          n === 0
            ? `${target.displayName} n’était connecté(e) sur aucun appareil.`
            : `${target.displayName} a été déconnecté(e) de ${n} appareil${n > 1 ? 's' : ''}.`,
        );
      } else {
        onDone(
          result,
          action === 'disable'
            ? `Le compte de ${target.displayName} est désactivé.`
            : `Le compte de ${target.displayName} est réactivé.`,
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <TextAreaField
        label="Motif"
        name="reason"
        required
        maxLength={500}
        hint="Conservé dans le journal des opérations."
        error={reasonError}
      />
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          pending={pending}
          variant={action === 'disable' ? 'danger' : 'primary'}
        >
          {copy.confirm}
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
