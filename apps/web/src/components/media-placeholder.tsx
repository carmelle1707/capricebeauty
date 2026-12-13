/**
 * Emplacement réservé à une photo ou une vidéo du salon qui n'existe pas encore.
 * Volontairement neutre et explicitement marqué : rien ne peut être pris pour une vraie
 * réalisation du salon. Il garde les proportions prévues par la maquette.
 */
export function MediaPlaceholder({
  label,
  framed = true,
  className = '',
}: {
  /** Ce que la photo montrera, par ex. « Intérieur du salon ». */
  label: string;
  /** Filet intérieur ; à retirer quand l'emplacement est fondu dans un dégradé (Hero). */
  framed?: boolean;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={`Photo à venir : ${label}`}
      className={`relative flex items-center justify-center overflow-hidden bg-sand ${className}`}
    >
      {framed ? (
        <span
          aria-hidden="true"
          className="absolute inset-3 rounded-[inherit] border border-gold-line/35"
        />
      ) : null}
      <span aria-hidden="true" className="relative px-4 text-center">
        <span className="block font-display text-lg text-cocoa italic">{label}</span>
        <span className="mt-1 block text-[11px] font-semibold tracking-[0.16em] text-cocoa uppercase">
          Photo à venir
        </span>
      </span>
    </div>
  );
}
