import type { Mastery } from "@/lib/graph/types";

const ORDER: { key: Mastery; state: string; label: string }[] = [
  { key: "green", state: "lit", label: "understood" },
  { key: "amber", state: "shaky", label: "shaky" },
  { key: "gap", state: "broken", label: "gaps" },
  { key: "untested", state: "open", label: "not checked yet" },
];

/** How much of a map the student really knows: one small square of card per topic, and the four counts in words. */
export function MasteryStrip({ counts }: { counts: Record<Mastery, number> & { total: number } }) {
  const shown = ORDER.filter((o) => counts[o.key]);
  return (
    <figure className="grid gap-2.5">
      <div className="flex flex-wrap gap-1" role="img" aria-label={shown.map((o) => `${counts[o.key]} ${o.label}`).join(", ")}>
        {shown.flatMap((o) => Array.from({ length: counts[o.key] }, (_, i) => <span key={`${o.key}${i}`} className="state h-5 w-7 !p-0" data-state={o.state} />))}
      </div>
      <figcaption className="text-muted">
        <strong className="text-ink">{counts.green} of {counts.total}</strong> understood
        {shown.filter((o) => o.key !== "green").map((o) => `, ${counts[o.key]} ${o.key === "gap" && counts.gap === 1 ? "gap" : o.label}`).join("")}
      </figcaption>
    </figure>
  );
}
