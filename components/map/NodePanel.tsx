"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { prerequisitesOf } from "@/lib/graph/dag";
import { dependentsOf } from "@/lib/graph/unlock";
import { blockedBy, cardStates } from "@/lib/graph/power";
import { STATE } from "@/components/board/labels";

export function NodePanel({ mapId, graph, nodeId, mastery, note, onSelect, onClose }: { mapId: string; graph: Graph; nodeId: string; mastery: Record<string, Mastery>; note?: string | null; onSelect: (id: string) => void; onClose: () => void }) {
  const node = graph.nodes.find((n) => n.id === nodeId);
  const headRef = useRef<HTMLHeadingElement>(null);
  const dragFrom = useRef<number | null>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    // On phones the panel is a bottom sheet: move focus into it, and let Escape close it.
    headRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nodeId]);
  if (!node) return null;
  const states = cardStates(graph, mastery);
  const gap = states[node.id] === "cut" ? blockedBy(graph, mastery, node.id) : null;
  const pre = prerequisitesOf(graph, node.id);
  const deps = dependentsOf(graph, node.id);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const q = `?node=${encodeURIComponent(node.id)}`;

  return (
    <aside
      className="card sheet-up grid content-start gap-5 self-start p-6 max-xl:fixed max-xl:inset-x-0 max-xl:bottom-0 max-xl:z-40 max-xl:max-h-[64dvh] max-xl:overflow-y-auto max-xl:pb-[max(1.5rem,env(safe-area-inset-bottom))] max-xl:pt-2 max-xl:shadow-[0_-14px_30px_#12305f66] sm:max-xl:inset-x-10"
      aria-labelledby="node-h"
    >
      <div
        className="-mx-6 -mb-4 grid h-7 cursor-grab touch-none place-items-center xl:hidden"
        onPointerDown={(e) => (dragFrom.current = e.clientY)}
        onPointerUp={(e) => {
          if (dragFrom.current !== null && e.clientY - dragFrom.current > 50) onClose();
          dragFrom.current = null;
        }}
        aria-hidden
      >
        <span className="h-1 w-12 rounded-full bg-edge" />
      </div>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 id="node-h" ref={headRef} tabIndex={-1} className="break-words text-[1.75rem] font-extrabold outline-none">{node.name}</h2>
          <p className="mt-2"><span className="state" data-state={states[node.id]}>{gap ? `Blocked by ${name(gap)}` : STATE[states[node.id]]}</span></p>
        </div>
        <button className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded hover:bg-paper-2" onClick={onClose} aria-label="Close topic"><X size={20} aria-hidden /></button>
      </div>
      {note && <p className="rounded bg-paper-2 p-3 font-semibold">{note}</p>}
      <div className="grid gap-1.5">
        <p>{node.summary}</p>
        <p className="text-muted">
          {node.fromNotes && node.pages.length ? `In your notes on page ${node.pages.join(", ")}.` : "Your notes don't explain this one. They assume you know it."}
        </p>
      </div>

      <div className="grid gap-1">
        <Link href={`/app/map/${mapId}/rootcause${q}`} className="btn btn-primary">Why am I stuck on this?</Link>
        <ul className="mt-1 divide-y divide-line font-semibold">
          <li><Link href={`/app/map/${mapId}/lesson${q}`} className="flex min-h-12 items-center underline-offset-4 hover:underline">Read a short lesson</Link></li>
          <li><Link href={`/app/map/${mapId}/teachback${q}`} className="flex min-h-12 items-center underline-offset-4 hover:underline">Teach it back</Link></li>
          <li><Link href={`/app/map/${mapId}/flaw${q}`} className="flex min-h-12 items-center underline-offset-4 hover:underline">Spot the mistake</Link></li>
        </ul>
      </div>

      {pre.length > 0 && (
        <div>
          <h3 className="font-body text-base font-semibold tracking-normal text-muted">Hangs from</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {pre.map((id) => (
              <li key={id}>
                <button className="state min-h-11 px-3 font-hand" data-state={states[id]} onClick={() => onSelect(id)}>{name(id)}<span className="sr-only">, {STATE[states[id]]}</span></button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {deps.length > 0 && <p className="text-muted">{deps.length} {deps.length === 1 ? "topic hangs" : "topics hang"} from this one.</p>}
    </aside>
  );
}
