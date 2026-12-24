"use client";

import { useMemo } from "react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { cardStates } from "@/lib/graph/power";
import { depths } from "@/lib/graph/dag";
import { STATE, type StateWords } from "./labels";

/** The same map as a list, foundations first: for anyone who can't use 3D or would rather read. */
export function TopicList({ graph, mastery, selected, path, onSelect, words = STATE }: { words?: StateWords; graph: Graph; mastery: Record<string, Mastery>; selected?: string | null; path?: string[] | null; onSelect?: (id: string) => void }) {
  const levels = useMemo(() => {
    const d = depths(graph);
    const max = Math.max(0, ...Object.values(d));
    return Array.from({ length: max + 1 }, (_, i) => graph.nodes.filter((n) => d[n.id] === i));
  }, [graph]);
  const states = useMemo(() => cardStates(graph, mastery), [graph, mastery]);

  return (
    <div className="grid gap-6">
      {levels.map((nodes, i) => (
        <section key={i} aria-labelledby={`lvl-${i}`}>
          <h3 id={`lvl-${i}`} className="font-body text-sm font-semibold tracking-normal text-muted">
            {i === 0 ? "Foundations" : `Level ${i + 1}`}
          </h3>
          <ul className="mt-1 divide-y divide-line">
            {nodes.map((n) => {
              const on = selected === n.id;
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => onSelect?.(n.id)} aria-pressed={on} className="flex w-full min-h-12 items-center gap-3 py-2 text-left">
                    <span className={`flex-1 font-hand text-lg font-semibold leading-tight ${on ? "underline decoration-[3px] underline-offset-4" : ""}`}>
                      {n.name}
                      {path?.includes(n.id) && <span className="sr-only">, on your way back</span>}
                    </span>
                    {!n.fromNotes && <span className="text-sm text-muted">Not in your notes</span>}
                    <span className="state" data-state={states[n.id]}>{words[states[n.id]]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
