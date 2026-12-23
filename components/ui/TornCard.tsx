/** A topic's card at the two moments that matter: ripped down the middle when the gap is found, taped up when it's fixed. */
export function TornCard({ name, mended = false, className = "" }: { name: string; mended?: boolean; className?: string }) {
  return (
    <span className={`torn font-hand font-bold leading-tight ${className}`} data-mended={mended || undefined}>
      <span className="torn-half"><span>{name}</span></span>
      <span className="torn-half" aria-hidden><span>{name}</span></span>
      {mended && <span className="torn-tape" aria-hidden />}
      {mended && <span className="torn-tape" aria-hidden />}
    </span>
  );
}
