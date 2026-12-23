/** Backtrack's mark: a card torn in two and taped back together. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <g transform="rotate(-7 24 24)">
        <path d="M5 11 27 10 24 16 28 23 23 30 25 38 6 39Z" fill="#fff" />
        <path d="M29 12 44 11 43 40 27 40 25 31 30 24 26 17Z" fill="#fff" />
        <path d="M13 18.5 36 21.5 35 28.5 12 25.5Z" fill="#ffe27a" />
      </g>
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] ${className}`}>
      <LogoMark />
      backtrack
    </span>
  );
}
