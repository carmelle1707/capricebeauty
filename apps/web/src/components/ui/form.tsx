import { type ComponentProps, type ReactNode, useId } from 'react';

type FieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  error?: string;
  hint?: ReactNode;
};

/** Champ de formulaire accessible : libellé visible, aide et erreur reliées au champ. */
export function Field({ label, error, hint, className, ...input }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className="mt-1.5 block h-11 w-full rounded-[3px] border border-line bg-white/70 px-3 text-[15px] text-ink transition-colors placeholder:text-muted/70 hover:border-cocoa/40 focus:border-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 aria-invalid:border-danger"
        {...input}
      />
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-[13px] leading-snug text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-1.5 text-[13px] leading-snug text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type TextAreaFieldProps = Omit<ComponentProps<'textarea'>, 'id'> & {
  label: string;
  error?: string;
  hint?: ReactNode;
};

export function TextAreaField({ label, error, hint, className, ...textarea }: TextAreaFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className="mt-1.5 block w-full rounded-[3px] border border-line bg-white/70 px-3 py-2.5 text-[15px] text-ink transition-colors hover:border-cocoa/40 focus:border-ink focus:outline-none aria-invalid:border-danger"
        {...textarea}
      />
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-[13px] leading-snug text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-1.5 text-[13px] leading-snug text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {
  label: string;
  error?: string;
  hint?: ReactNode;
};

export function SelectField({
  label,
  error,
  hint,
  className,
  children,
  ...select
}: SelectFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className="mt-1.5 block h-11 w-full rounded-[3px] border border-line bg-white/70 px-3 text-[15px] text-ink hover:border-cocoa/40 focus:border-ink focus:outline-none aria-invalid:border-danger"
        {...select}
      >
        {children}
      </select>
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-[13px] leading-snug text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-1.5 text-[13px] leading-snug text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type CheckboxFieldProps = Omit<ComponentProps<'input'>, 'id' | 'type'> & {
  label: string;
  hint?: ReactNode;
};

export function CheckboxField({ label, hint, className, ...input }: CheckboxFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`flex gap-3 ${className ?? ''}`}>
      <input
        id={id}
        type="checkbox"
        aria-describedby={hintId}
        className="mt-0.5 size-5 shrink-0 accent-ink"
        {...input}
      />
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="mt-0.5 text-[13px] leading-snug text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'quiet' | 'danger' | 'danger-quiet';
  pending?: boolean;
};

export function Button({
  variant = 'primary',
  pending = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  const styles = {
    primary: 'h-11 bg-ink px-5 text-cream hover:bg-cocoa disabled:bg-cocoa/60',
    danger: 'h-11 bg-danger px-5 text-cream hover:bg-danger/90 disabled:bg-danger/60',
    quiet:
      'h-9 px-3 text-cocoa underline-offset-4 hover:text-ink hover:underline disabled:text-muted',
    'danger-quiet': 'h-9 px-3 text-danger underline-offset-4 hover:underline disabled:text-muted',
  }[variant];
  return (
    <button
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={`inline-flex items-center justify-center rounded-[3px] text-sm font-semibold tracking-wide transition-colors disabled:cursor-not-allowed ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** Message de formulaire annoncé aux lecteurs d'écran. */
export function FormMessage({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  const color = {
    error: 'border-danger/30 bg-danger/5 text-danger',
    success: 'border-success/30 bg-success/5 text-success',
    info: 'border-gold/40 bg-sand/60 text-cocoa',
  }[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-[3px] border px-3.5 py-3 text-sm leading-snug ${color}`}
    >
      {children}
    </div>
  );
}
