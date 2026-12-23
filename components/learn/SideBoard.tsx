"use client";

import { useSyncExternalStore } from "react";
import { Board } from "@/components/board/Board";
import type { Graph, Mastery } from "@/lib/graph/types";

const WIDE = "(min-width: 1280px)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** A study step with the student's board pinned up beside it, so they can see what they're mending. Wide screens only. */
export function SideBoard({ graph, mastery, nodeId, path, children }: { graph: Graph; mastery: Record<string, Mastery>; nodeId: string; path?: string[]; children: React.ReactNode }) {
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="min-w-0">{children}</div>
      {wide && (
        <div className="min-w-0">
          <div className="sticky top-4">
            <Board graph={graph} mastery={mastery} selected={nodeId} path={path} height={600} label="Where this topic sits on your map" />
          </div>
        </div>
      )}
    </div>
  );
}
