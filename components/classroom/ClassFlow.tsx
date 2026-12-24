"use client";

import Link from "next/link";
import { useState } from "react";
import { sendResult } from "@/app/class/[code]/actions";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";
import { TornCard } from "@/components/ui/TornCard";
import type { Graph, Mastery } from "@/lib/graph/types";

type Result = { target: string; root: string | null };
type Props = { code: string; mapId: string; subjectId: string; graph: Graph; mastery: Record<string, Mastery>; result: Result | null };

/** A student's own diagnosis inside a class. The result counts for the class as soon as it's found. */
export function ClassFlow(props: Props) {
  // Saving answers can refresh this page underneath the student: keep what they started with.
  const [{ code, mapId, subjectId, graph, mastery, result }] = useState(props);
  const [sent, setSent] = useState<{ state: "no" | "sending" | "yes" | "failed"; result?: Result }>({ state: "no" });

  async function send(r: Result) {
    setSent({ state: "sending", result: r });
    const { ok } = await sendResult(code, r).catch(() => ({ ok: false }));
    setSent({ state: ok ? "yes" : "failed", result: r });
  }

  if (result) return <Finished mapId={mapId} result={result} fixed={result.root !== null && mastery[result.root] === "green"} name={(id) => graph.nodes.find((n) => n.id === id)?.name ?? id} />;
  return (
    <div className="grid gap-5">
      {sent.state === "yes" && <p role="status" className="slip justify-self-start px-4 py-2 font-semibold">Counted for the class, without your name.</p>}
      {sent.state === "failed" && (
        <div role="alert" className="alert flex flex-wrap items-center gap-3">
          <span className="flex-1">Your result didn&apos;t reach the class.</span>
          <button className="btn btn-soft btn-sm" onClick={() => send(sent.result!)}>Send it again</button>
        </div>
      )}
      <RootCauseRunner mapId={mapId} subjectId={subjectId} graph={graph} mastery={mastery} recentGreen={[]} initialTarget={null} allowRestart={false} onFinish={send} />
    </div>
  );
}

/** Coming back to the link after finishing. */
export function Finished({ mapId, result, fixed, name }: { mapId: string; result: Result; fixed: boolean; name: (id: string) => string }) {
  const { root, target } = result;
  return (
    <section className="max-w-2xl">
      <h1 className="text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold">
        {!root ? "You're done, and nothing was torn" : fixed ? "You fixed it:" : "You found your gap:"}
        {root && <span className="mt-6 block text-[clamp(2.4rem,4.4vw,3.6rem)] tracking-normal"><TornCard name={name(root)} mended={fixed} /></span>}
      </h1>
      <p className="mt-8 max-w-[50ch] text-lg leading-relaxed">
        {!root ? `Your answers didn't show a missing foundation under ${name(target)}. Your map is still here if you want to try another topic.`
          : fixed ? `${name(target)} should make more sense now. Your map shows what to try next.`
          : `That's what was making ${name(target)} hard. A short lesson on it, from your class notes, is the next step.`}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        {root && !fixed && <Link href={`/app/map/${mapId}/lesson?node=${encodeURIComponent(root)}&target=${encodeURIComponent(target)}`} className="btn btn-primary min-h-14 px-7 text-lg">Start the lesson</Link>}
        <Link href={`/app/map/${mapId}`} className={`btn min-h-14 px-6 text-lg ${root && !fixed ? "btn-soft" : "btn-primary"}`}>Open my map</Link>
      </div>
    </section>
  );
}
