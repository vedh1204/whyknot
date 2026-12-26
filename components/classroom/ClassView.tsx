"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Board } from "@/components/board/Board";
import { CLASS_STATE } from "@/components/board/labels";
import { TornCard } from "@/components/ui/TornCard";
import { headline, type ClassSummary, type SharedGap, type Tally } from "@/lib/class";
import { depths } from "@/lib/graph/dag";
import type { Graph, Mastery } from "@/lib/graph/types";
import { dependentsOf, recoveryPath } from "@/lib/graph/unlock";

const LEGEND = [
  { state: "broken", means: "a quarter or more of the class has a gap" },
  { state: "cut", means: "rests on a torn one" },
  { state: "shaky", means: "mixed, or only a few were asked" },
  { state: "lit", means: "most understand it" },
  { state: "open", means: "nobody was asked" },
];
const NONE = {};
const BIG = "text-[clamp(2.2rem,3.8vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.04em]";

/** One small square of card per student who finished. */
function Squares({ parts, label }: { parts: [string, number][]; label: string }) {
  return (
    <div className="flex flex-wrap gap-1" role="img" aria-label={label}>
      {parts.flatMap(([state, n]) => Array.from({ length: n }, (_, i) => <span key={state + i} className="state h-5 w-7 !p-0" data-state={state} />))}
    </div>
  );
}

function inWords(t: Tally | undefined, finished: number): string {
  if (!t) return "Nobody was asked about this one.";
  const asked = t.gap + t.shaky + t.understood;
  const said = [t.gap && `${t.gap} ${t.gap === 1 ? "has" : "have"} a gap`, t.shaky && `${t.shaky} ${t.shaky === 1 ? "is" : "are"} shaky`, t.understood && `${t.understood} understood it`].filter(Boolean);
  return `${said.join(", ")}.${finished > asked ? ` ${finished - asked} ${finished - asked === 1 ? "wasn't" : "weren't"} asked.` : ""}`;
}

/** What a class has in common: the gap to teach first, the class as one map, and every topic in numbers. */
export function ClassView({ title, graph: given, summary, mapId, side, note }: {
  title: string;
  graph: Graph;
  summary: ClassSummary;
  /** The teacher's own map, for the lesson link. Left out in the sample. */
  mapId?: string;
  /** Beside the headline: the join code. */
  side?: React.ReactNode;
  /** Above the title, for the sample's label. */
  note?: React.ReactNode;
}) {
  // The page refreshes itself as results come in. Keep the same map, so the board changes instead of starting over.
  const [graph] = useState(given);
  const [picked, setPicked] = useState<string | null>(null);

  const head = headline(summary);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const shown = picked ?? (head.kind === "shared" ? head.id : null);
  const gap = summary.shared.find((g) => g.id === shown);
  const target = gap?.targets.find((t) => t.id !== gap.id)?.id;
  const rest = summary.shared.filter((g) => head.kind !== "shared" || g.id !== head.id);
  const top = head.kind === "shared" ? summary.shared[0] : null;
  const above = top ? dependentsOf(graph, top.id).length : 0;
  const order = useMemo(() => {
    const d = depths(graph);
    return [...graph.nodes].sort((a, b) => d[a.id] - d[b.id]);
  }, [graph]);

  return (
    <div className="px-5 pb-12 pt-7 md:px-10">
      {note}
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="text-muted" role="status">
        {summary.joined > 0 && `${summary.finished} of ${summary.joined} ${summary.joined === 1 ? "student" : "students"} finished`}
      </p>

      <div className="mt-6 grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,.72fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-7">
          {head.kind === "shared" && top ? (
            <section aria-labelledby="first-h">
              <h2 id="first-h" className={BIG}>
                {head.open} of {summary.finished} are held up at
                <span className="mt-5 block tracking-normal"><TornCard name={name(head.id)} /></span>
              </h2>
              <p className="mt-8 max-w-[46ch] text-lg leading-relaxed">
                <Reported gap={top} name={name} />
                {above > 0 && ` ${above} other ${above === 1 ? "topic builds" : "topics build"} on it, so teach it first.`}
              </p>
              <div className="mt-5">
                <Squares
                  parts={[["broken", head.open], ["lit", head.fixed], ["open", summary.finished - head.open - head.fixed]]}
                  label={`${head.open} still have the gap, ${head.fixed} have fixed it, ${summary.finished - head.open - head.fixed} have a different gap or none`}
                />
                <p className="mt-2 text-muted">Each square is a student.{head.fixed > 0 && ` ${head.fixed} ${head.fixed === 1 ? "has" : "have"} already fixed it.`}</p>
              </div>
              {mapId && <Link href={`/app/map/${mapId}/lesson?node=${encodeURIComponent(head.id)}`} className="btn btn-primary mt-6 min-h-14 px-7 text-lg">Open the lesson on {name(head.id)}</Link>}
            </section>
          ) : (
            <section>
              <h2 className={BIG}>
                {head.kind === "empty" ? "Nobody has joined yet" : head.kind === "waiting" ? "Results are on their way" : head.kind === "clear" ? "No gaps found" : head.kind === "fixed" ? "Every gap is fixed" : "No gap in common"}
              </h2>
              <p className="mt-4 max-w-[44ch] text-lg leading-relaxed">
                {head.kind === "empty" ? "Put the code on the board. Students pick the topic they're stuck on and answer a few questions."
                  : head.kind === "waiting" ? `They show once ${head.more} more ${head.more === 1 ? "student finishes" : "students finish"}. With fewer than three, a total could point at one person.`
                  : head.kind === "clear" ? "Nobody's answers showed a missing foundation under the topic they picked."
                  : head.kind === "fixed" ? `${head.count} ${head.count === 1 ? "student" : "students"} had a gap and understand it now.`
                  : "The gaps found so far are different for each student, so there's no one thing to teach the whole class."}
              </p>
            </section>
          )}
          {side}
          {rest.length > 0 && (
            <section aria-labelledby="rest-h">
              <h2 id="rest-h" className="text-2xl font-extrabold">{head.kind === "shared" ? "Also holding students up" : "Gaps found"}</h2>
              <ul className="mt-3 grid gap-2.5">
                {rest.map((g) => (
                  <li key={g.id}>
                    <button type="button" className="card grid w-full gap-2 px-4 py-3 text-left" aria-pressed={shown === g.id} onClick={() => setPicked(g.id)}>
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="font-hand text-xl font-bold">{name(g.id)}</span>
                        <span>{g.found - g.fixed > 0 ? `${g.found - g.fixed} of ${summary.finished}` : "All fixed"}</span>
                      </span>
                      <Squares parts={[["broken", g.found - g.fixed], ["lit", g.fixed]]} label={`${g.found - g.fixed} still have the gap, ${g.fixed} have fixed it`} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="min-w-0">
          <ClassBoard graph={graph} results={JSON.stringify(summary.mastery)} shown={shown} target={target ?? null} onSelect={setPicked} />
          {summary.ready && (
            <>
              {shown && (
                <p className="card px-5 py-4" role="status">
                  <strong className="mr-2 font-hand text-xl">{name(shown)}</strong> {inWords(summary.tally[shown], summary.finished)}
                </p>
              )}
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2" aria-label="What the colours mean">
                {LEGEND.map((l) => <li key={l.state} className="flex items-center gap-2"><span className="state h-5 w-7 !p-0" data-state={l.state} aria-hidden /> {l.means}</li>)}
              </ul>
            </>
          )}
        </div>
      </div>

      {summary.ready && (
        <details className="card mt-10 px-5 py-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold">Every topic in numbers</summary>
          <div className="mb-3 mt-1 overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b border-line">{["Topic", "Gap", "Shaky", "Got it", "Not asked"].map((h, i) => <th key={h} scope="col" className={`py-2 align-bottom font-semibold text-muted max-sm:text-sm ${i ? "pl-3 text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {order.map((n) => {
                  const t = summary.tally[n.id] ?? { gap: 0, shaky: 0, understood: 0 };
                  return (
                    <tr key={n.id}>
                      <th scope="row" className="py-2.5 font-hand text-lg font-semibold leading-tight">{n.name}</th>
                      {[t.gap, t.shaky, t.understood, summary.finished - t.gap - t.shaky - t.understood].map((v, i) => <td key={i} className={`pl-3 text-right tabular-nums ${v ? "" : "text-muted"}`}>{v}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}

/** Takes the results as text, so a refresh that brought nothing new leaves the board alone. */
function ClassBoard({ graph, results, shown, target, onSelect }: { graph: Graph; results: string; shown: string | null; target: string | null; onSelect: (id: string) => void }) {
  const mastery = useMemo(() => JSON.parse(results) as Record<string, Mastery>, [results]);
  const path = useMemo(() => (shown && target ? recoveryPath(graph, shown, target) : []), [graph, shown, target]);
  return <Board graph={graph} mastery={mastery} intro={NONE} selected={shown} path={path} onSelect={onSelect} height={620} label="The class as one map" words={CLASS_STATE} />;
}

/** What the students themselves thought the problem was. */
function Reported({ gap, name }: { gap: SharedGap; name: (id: string) => string }) {
  const others = gap.targets.filter((t) => t.id !== gap.id).slice(0, 2);
  if (!others.length) return <>That&apos;s the topic they picked themselves, and everything under it held up.</>;
  return <>They said they were stuck on {others.map((t) => `${name(t.id)} (${t.count})`).join(" and ")}. The gap is underneath.</>;
}
