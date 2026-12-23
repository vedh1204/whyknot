import { STATE } from "@/components/board/labels";
import type { CardState } from "@/lib/graph/power";

const MEANS: [CardState, string][] = [
  ["lit", "you've shown you know it"],
  ["shaky", "right, but not sure"],
  ["open", "nothing in the way"],
  ["cut", "something under it is torn"],
  ["broken", "start here"],
];

/** What the card colours mean, in words. */
export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[.95rem] text-muted" aria-label="What the colours mean">
      {MEANS.map(([state, words]) => (
        <li key={state} className="flex items-center gap-2"><span className="state" data-state={state}>{STATE[state]}</span> {words}</li>
      ))}
      <li className="flex items-center gap-2"><span className="slip px-2 py-0.5"><span className="block border border-dashed border-ink/60 px-1 text-[.8rem] font-semibold leading-snug text-ink">dashed</span></span> not in your notes</li>
    </ul>
  );
}
