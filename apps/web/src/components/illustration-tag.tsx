/**
 * Mention discrète « Visuel d'illustration » posée sur une photo de banque d'images, pour
 * qu'aucune personne photographiée ne soit prise pour une cliente ou une employée du salon.
 * Le parent doit être positionné (`relative`).
 */
export function IllustrationTag({
  media,
  className = 'top-2.5 right-2.5',
}: {
  media: { illustration?: boolean } | null | undefined;
  className?: string;
}) {
  if (!media?.illustration) return null;
  return (
    <span
      className={`pointer-events-none absolute z-[1] rounded-full bg-ink/45 px-2 py-[3px] text-[9.5px] leading-none font-medium tracking-[0.06em] text-cream backdrop-blur-[2px] ${className}`}
    >
      Visuel d’illustration
    </span>
  );
}
