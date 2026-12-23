import { depths, prerequisitesOf } from "./dag";
import type { Graph, Mastery } from "./types";

/**
 * What each topic hangs from, and whether it holds.
 * lit: the student has shown they understand it.
 * open: nothing underneath is broken, so it can be learned now. Not a claim that it's understood.
 * cut: something it needs is broken.
 * broken: a gap.
 */
export type Power = "lit" | "open" | "cut" | "broken";

export function powerOf(graph: Graph, mastery: Record<string, Mastery>): Record<string, Power> {
  const out: Record<string, Power> = {};
  const visiting = new Set<string>();
  const read = (id: string): Power => {
    if (out[id]) return out[id];
    if (mastery[id] === "gap") return (out[id] = "broken");
    // A topic the student already understands passes power on, whatever is underneath it.
    if (mastery[id] === "green") return (out[id] = "lit");
    if (visiting.has(id)) return "open"; // a loop; saved maps have none
    visiting.add(id);
    const blocked = prerequisitesOf(graph, id).some((p) => ["broken", "cut"].includes(read(p)));
    visiting.delete(id);
    return (out[id] = blocked ? "cut" : "open");
  };
  graph.nodes.forEach((n) => read(n.id));
  return out;
}

/** The most foundational gap holding a topic back, or null when nothing underneath it is broken. */
export function blockedBy(graph: Graph, mastery: Record<string, Mastery>, id: string): string | null {
  const power = powerOf(graph, mastery);
  const depth = depths(graph);
  const seen = new Set([id]);
  const queue = [id];
  const gaps: string[] = [];
  while (queue.length) {
    for (const p of prerequisitesOf(graph, queue.shift()!)) {
      if (seen.has(p) || power[p] === "lit" || power[p] === "open") continue;
      seen.add(p);
      queue.push(p);
      if (power[p] === "broken") gaps.push(p);
    }
  }
  return gaps.sort((a, b) => depth[a] - depth[b])[0] ?? null;
}

/** When power comes back: for each topic that changes, how many steps after the fix the current reaches it. */
export function surge(graph: Graph, before: Record<string, Mastery>, after: Record<string, Mastery>): Record<string, number> {
  const was = powerOf(graph, before), now = powerOf(graph, after);
  const depth = depths(graph);
  const off = (p: Power) => p === "cut" || p === "broken";
  const steps: Record<string, number> = {};
  for (const { id } of [...graph.nodes].sort((a, b) => depth[a.id] - depth[b.id])) {
    if (!off(was[id]) || off(now[id])) continue;
    const waits = prerequisitesOf(graph, id).flatMap((p) => (p in steps ? [steps[p] + 1] : []));
    steps[id] = waits.length ? Math.max(...waits) : 0;
  }
  return steps;
}

/** What a topic's card shows: its power, or "shaky" when the student half-understands it and nothing under it is broken. */
export type CardState = Power | "shaky";

export function cardStates(graph: Graph, mastery: Record<string, Mastery>): Record<string, CardState> {
  return Object.fromEntries(Object.entries(powerOf(graph, mastery)).map(([id, p]) => [id, p === "open" && mastery[id] === "amber" ? "shaky" : p]));
}

/** In what order a change reaches each topic, whichever way it goes: a new gap runs up the map just as a fix does. */
export function spread(graph: Graph, was: Record<string, Mastery>, now: Record<string, Mastery>): Record<string, number> {
  return { ...surge(graph, now, was), ...surge(graph, was, now) };
}
