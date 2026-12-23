"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Board } from "@/components/board/Board";
import { MasteryStrip } from "@/components/ui/MasteryStrip";
import { copyFor } from "@/components/dashboard/NextMoveHero";
import { masteryCounts, nextMove } from "@/lib/focus";
import type { Graph, Mastery } from "@/lib/graph/types";

/** The subject's map, shown first: what to study next on it, how much is understood, and the board itself. */
export function SubjectMap({ mapId, title, graph, mastery }: { mapId: string; title: string; graph: Graph; mastery: Record<string, Mastery> }) {
  const router = useRouter();
  const move = nextMove(graph, mastery);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const c = copyFor(move, name, mapId);
  const focus = "nodeId" in move ? move.nodeId : null;
  const mapHref = `/app/map/${mapId}`;

  return (
    <section aria-labelledby="map-h" className="mt-6 grid gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start">
      <div className="print-card mt-4 grid min-w-0 content-start gap-6 p-6 sm:p-7">
        <div>
          <h2 id="map-h" className="text-[1.75rem] font-extrabold [overflow-wrap:anywhere]">Next: {c.title}</h2>
          <p className="mt-3 text-ink-2">{c.line}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={c.href} className="btn btn-primary">{c.action}</Link>
            {c.href !== mapHref && <Link href={mapHref} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Open the full map</Link>}
          </div>
        </div>
        <div className="border-t border-line pt-5">
          <p className="mb-3 break-words font-semibold">{title}</p>
          <MasteryStrip counts={masteryCounts(graph, mastery)} />
        </div>
      </div>
      <div className="min-w-0 max-md:-mx-4 lg:-mt-2">
        <Board graph={graph} mastery={mastery} selected={focus} onSelect={(id) => router.push(`${mapHref}?pick=${encodeURIComponent(id)}`)} height={520} />
      </div>
    </section>
  );
}
