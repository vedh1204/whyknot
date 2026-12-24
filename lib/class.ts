import { depths } from "./graph/dag";
import type { Graph, Mastery } from "./graph/types";

/** One student's result, as the server holds it. It never leaves the server: a teacher only gets the summary. */
export type Member = {
  /** The topic they said they were stuck on. */
  target: string | null;
  /** The gap their diagnosis found, or null when nothing was torn. */
  root: string | null;
  finished: boolean;
  mastery: Record<string, Mastery>;
};

export type SharedGap = {
  id: string;
  /** Students whose diagnosis ended here. */
  found: number;
  /** How many of those now understand it. */
  fixed: number;
  /** What those students had said they were stuck on, most common first. */
  targets: { id: string; count: number }[];
};
export type Tally = { gap: number; shaky: number; understood: number };

export type ClassSummary = {
  joined: number;
  finished: number;
  /** False until enough students have finished for a total not to point at anyone. */
  ready: boolean;
  shared: SharedGap[];
  /** Students whose diagnosis found no gap. */
  clear: number;
  /** For each topic at least one student was checked on. */
  tally: Record<string, Tally>;
  /** The class as one map, for the board. */
  mastery: Record<string, Mastery>;
};

export const MIN_FINISHED = 3;
/** The most students one code lets in. */
export const MAX_MEMBERS = 100;

export function classSummary(graph: Graph, members: Member[]): ClassSummary {
  const done = members.filter((m) => m.finished);
  const ready = done.length >= MIN_FINISHED;
  const summary: ClassSummary = { joined: members.length, finished: done.length, ready, shared: [], clear: 0, tally: {}, mastery: {} };
  if (!ready) return summary;

  const depth = depths(graph);
  const onMap = new Set(graph.nodes.map((n) => n.id));
  const gaps = new Map<string, { found: number; fixed: number; targets: Map<string, number> }>();
  for (const { root, target, mastery } of done) {
    if (!root) summary.clear++;
    else if (onMap.has(root)) {
      const g = gaps.get(root) ?? { found: 0, fixed: 0, targets: new Map() };
      g.found++;
      if (mastery[root] === "green") g.fixed++;
      if (target && onMap.has(target)) g.targets.set(target, (g.targets.get(target) ?? 0) + 1);
      gaps.set(root, g);
    }
    for (const [id, state] of Object.entries(mastery)) {
      if (!onMap.has(id) || state === "untested") continue;
      const t = (summary.tally[id] ??= { gap: 0, shaky: 0, understood: 0 });
      t[state === "gap" ? "gap" : state === "amber" ? "shaky" : "understood"]++;
    }
  }

  summary.shared = [...gaps]
    .map(([id, g]) => ({ id, found: g.found, fixed: g.fixed, targets: [...g.targets].map(([t, count]) => ({ id: t, count })).sort((a, b) => b.count - a.count || depth[a.id] - depth[b.id]) }))
    .sort((a, b) => b.found - b.fixed - (a.found - a.fixed) || b.found - a.found || depth[a.id] - depth[b.id]);

  for (const [id, t] of Object.entries(summary.tally)) {
    const checked = t.gap + t.shaky + t.understood;
    summary.mastery[id] =
      t.gap >= 2 && t.gap * 4 >= done.length ? "gap"
      : checked * 3 >= done.length && t.understood * 3 >= checked * 2 ? "green"
      : "amber";
  }
  return summary;
}

/** A join code as typed by a student, tidied up, or null if it can't be one. */
export function normaliseCode(typed: string): string | null {
  const code = typed.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export type Headline =
  | { kind: "empty" }
  | { kind: "waiting"; more: number }
  | { kind: "clear" }
  | { kind: "fixed"; count: number }
  /** Gaps, but none that two students share. */
  | { kind: "scattered" }
  | { kind: "shared"; id: string; open: number; fixed: number };

/** The one thing the class page says first. */
export function headline(s: ClassSummary): Headline {
  if (!s.joined) return { kind: "empty" };
  if (!s.ready) return { kind: "waiting", more: MIN_FINISHED - s.finished };
  const top = s.shared[0];
  if (!top) return { kind: "clear" };
  const open = top.found - top.fixed;
  if (!open) return { kind: "fixed", count: s.shared.reduce((n, g) => n + g.fixed, 0) };
  return open < 2 ? { kind: "scattered" } : { kind: "shared", id: top.id, open, fixed: top.fixed };
}
