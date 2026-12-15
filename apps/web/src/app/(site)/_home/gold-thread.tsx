/**
 * Fil d'or vertical entre deux sections : il se trace au défilement (`ScrollReveal`) et mène
 * le regard vers la suite. Sans JavaScript ou avec « moins d'animations », il est simplement
 * dessiné.
 */
export function GoldThread({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex justify-center ${className}`}>
      <svg viewBox="0 0 12 80" fill="none" className="h-16 w-3 lg:h-20">
        <path
          data-draw
          d="M6 0V68"
          pathLength={1}
          strokeDasharray={1}
          stroke="#b48e57"
          strokeOpacity={0.7}
          strokeWidth={1}
        />
        <path data-draw-end d="M6 68L10 74L6 80L2 74Z" fill="#b48e57" fillOpacity={0.8} />
      </svg>
    </div>
  );
}
