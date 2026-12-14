'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';

/**
 * Fenêtre modale basée sur l'élément natif <dialog> : piège du focus et arrière-plan
 * inerte sont assurés par le navigateur. L'ouverture est pilotée uniquement par `open`.
 */
export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Fenêtre plus large (ticket de caisse). */
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // Page quittée (Next garde l'écran précédent en mémoire, masqué) ou fenêtre démontée :
    // une fenêtre modale restée ouverte bloquerait tous les clics de la page suivante.
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Échap : l'état React décide de la fermeture. On n'écoute pas l'événement `close`,
      // déclenché aussi par une fermeture programmée (passage d'une fenêtre à la suivante).
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // clic sur le fond
      }}
      className={`m-auto w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-[4px] border border-line bg-cream p-0 text-ink backdrop:bg-ink/40`}
    >
      {open ? (
        <div className="p-6 sm:p-8">
          <h2 id={titleId} className="font-display text-[1.75rem] leading-tight">
            {title}
          </h2>
          {description ? (
            <div className="mt-2 text-sm leading-relaxed text-muted">{description}</div>
          ) : null}
          <div className="mt-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
