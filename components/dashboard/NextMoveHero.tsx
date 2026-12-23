"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Board } from "@/components/board/Board";
import { LocalDay } from "@/components/planner/Countdown";
import { estimateMinutes } from "@/lib/graph/unlock";
import { MasteryStrip } from "@/components/ui/MasteryStrip";
import type { Graph, Mastery } from "@/lib/graph/types";
import type { NextMove } from "@/lib/focus";
import { masteryCounts } from "@/lib/focus";

export type HeroMap = { id: string; title: string; subjectName: string; graph: Graph; mastery: Record<string, Mastery> };

export function copyFor(move: NextMove, name: (id: string) => string, mapId: string | null) {
  switch (move.kind) {
    case "lesson":
      return {
        kicker: "Your biggest gap",
        title: name(move.nodeId),
        line: move.unlocks
          ? `Fix this and ${move.unlocks} ${move.unlocks === 1 ? "topic that hangs" : "topics that hang"} from it ${move.unlocks === 1 ? "is" : "are"} free again.`
          : "Your answers showed a gap here. Start with a short lesson, then try a fresh question.",
        action: "Start the lesson",
        href: `/app/map/${mapId}/lesson?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "teachback":
      return {
        kicker: "Nearly solid",
        title: name(move.nodeId),
        line: "You got it right, but with some doubt. Explaining it in your own words is the quickest way to make it stick.",
        action: "Explain it back",
        href: `/app/map/${mapId}/teachback?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "diagnose":
      return {
        kicker: "First check",
        title: name(move.nodeId),
        line: "A few questions will show which earlier ideas need work. Your first check sets the starting point.",
        action: "Find my root cause",
        href: `/app/map/${mapId}/rootcause?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "done":
      return {
        kicker: "Every concept understood",
        title: "Keep it that way",
        line: "Quick one-question checks bring back anything that starts to slip.",
        action: "Open my map",
        href: `/app/map/${mapId}`,
      };
    case "upload":
      return {
        kicker: "First step",
        title: "Drop in your notes",
        line: "A PDF or pasted text. Backtrack builds a map of how the ideas connect, then finds the one you're missing.",
        action: "Add a subject",
        href: "/app/subjects",
      };
  }
}

/** One primary action, with scheduled revision and supporting evidence kept nearby. */
export function NextMoveHero({ map, move, due = [], upcoming, subject }: {
  map: HeroMap | null; move: NextMove; due?: string[]; upcoming?: { name: string; iso: string }; subject?: string;
}) {
  const router = useRouter();
  const name = (id: string) => map?.graph.nodes.find((n) => n.id === id)?.name ?? id;
  const revise = due.length > 0 && (move.kind === "done" || move.kind === "diagnose");
  const c = revise
    ? { kicker: "Revision due", title: due[0], line: "Start with the oldest check. One question per concept will show what you still remember.", action: "Start revision", href: "/app/review" }
    : move.kind === "upload" && subject
      ? { ...copyFor(move, name, null), action: "Add your notes", href: `/app/subjects/${subject}` }
      : copyFor(move, name, map?.id ?? null);
  const focus = !revise && "nodeId" in move ? move.nodeId : null;
  const minutes = revise ? due.length : move.kind === "diagnose" ? 3
    : focus && map ? estimateMinutes([focus], map.mastery) : 0;

  const heading = "text-[clamp(2.4rem,4.6vw,4.25rem)] font-extrabold leading-[0.97] tracking-[-0.045em] [overflow-wrap:anywhere]";
  if (!map)
    return (
      <section aria-labelledby="move-h" className="grid items-center gap-10 px-5 pb-12 pt-10 md:px-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:pt-16">
        <div>
          <h1 id="move-h" className={heading}>{c.title}</h1>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed">{c.line}</p>
          <Link href={c.href} className="btn btn-primary mt-7 min-h-14 px-7 text-lg">{c.action}</Link>
        </div>
        <aside className="sticky-note max-w-md rotate-[1.4deg] p-7">
          <h2 className="text-2xl font-extrabold">What to bring</h2>
          <p className="mt-3 leading-relaxed">One PDF, or a few paragraphs of notes, on something you&apos;ve tried to learn more than once.</p>
          <Link className="mt-3 inline-flex min-h-11 items-center font-bold underline underline-offset-4" href="/try">Or try it on sample notes first</Link>
        </aside>
      </section>
    );

  return (
    <section aria-labelledby="move-h" className="grid gap-x-4 lg:grid-cols-[minmax(0,.72fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col justify-center px-5 pb-4 pt-9 md:px-10 lg:pr-0">
        <h1 id="move-h" className={heading}>
          <span className="sr-only">Study next: </span>{c.title}
        </h1>
        <p className="mt-5 max-w-[42ch] text-lg leading-relaxed"><strong>{c.kicker}.</strong> {c.line}{minutes > 0 && ` About ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`}</p>
        <Link href={c.href} className="btn btn-primary mt-7 min-h-14 self-start px-7 text-lg">{c.action}</Link>
        <p className="mt-5 text-muted">
          {due.length ? (
            <Link href="/app/review" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {revise ? `${due.length} ${due.length === 1 ? "check" : "checks"} due, one question each` : `${due.length} quick ${due.length === 1 ? "check is" : "checks are"} due too: ${due[0]}${due.length > 1 ? ` and ${due.length - 1} more` : ""}`}
            </Link>
          ) : upcoming ? (
            <>Next check: {upcoming.name}, <LocalDay iso={upcoming.iso} />.</>
          ) : "Understand your first topic and Backtrack starts checking you still remember it."}
        </p>
      </div>
      <div className="min-w-0">
        <Board graph={map.graph} mastery={map.mastery} selected={focus} onSelect={(id) => router.push(`/app/map/${map.id}?pick=${encodeURIComponent(id)}`)} height={580} />
      </div>
      <div className="grid gap-x-10 gap-y-3 px-5 pb-4 md:px-10 lg:col-span-2 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
        <p>
          <span className="block font-semibold">{map.title}</span>
          <Link href={`/app/map/${map.id}${focus && move.kind === "lesson" ? `?root=${encodeURIComponent(focus)}` : ""}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Open the full map</Link>
        </p>
        <MasteryStrip counts={masteryCounts(map.graph, map.mastery)} />
      </div>
    </section>
  );
}
