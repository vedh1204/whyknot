/** WhyKnot's mark: a question mark tied in string on a scrap of paper, with a pushpin for its dot. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <g transform="rotate(-5 24 24)" fill="none" strokeLinecap="round">
        <path d="M4 3.5 44 2.5 45 45.5 5 46Z" fill="#fff" />
        <path d="M36 28.5C28 31 13 27 13 16.5C13 6.5 34.5 5.5 34.5 16C34.5 23.5 25 22.5 25 33" stroke="#221b2b" strokeWidth="5" />
        {/* The string crosses over itself: a paper-coloured edge, then the string again on top. */}
        <path d="M30.5 22.6C27.6 24.6 25 27 25 33" stroke="#fff" strokeWidth="8.4" strokeLinecap="butt" />
        <path d="M30.5 22.6C27.6 24.6 25 27 25 33" stroke="#221b2b" strokeWidth="5" />
        <circle cx="25" cy="41" r="3.7" fill="#e2432f" />
      </g>
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] ${className}`}>
      <LogoMark />
      WhyKnot
    </span>
  );
}
