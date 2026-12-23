import { depths } from "./dag";
import type { Graph } from "./types";

/** Distances in scene units: between columns, between topics in a column, and between a topic and a passing wire. */
export const COLUMN = 40;
export const GAP = 26;
const WIRE_GAP = 11;

export type Point = { x: number; y: number };
export type Wire = { source: string; target: string; points: Point[] };
export type Circuit = { at: Record<string, Point>; wires: Wire[] };

type Item = { key: string; topic: boolean; prev: Item[]; next: Item[]; y: number };

/**
 * Lays a concept map out like a circuit board: foundations in the first column, each topic to the right of what
 * it needs, and wires that only run along or straight up and down. A wire that skips columns gets a slot in each
 * one, so it never runs through a topic it isn't connected to. No physics and no randomness: always the same map.
 */
export function circuit(graph: Graph): Circuit {
  const depth = depths(graph);
  const columns: Item[][] = [];
  const topics = new Map<string, Item>();
  const put = (col: number, item: Item) => ((columns[col] ??= []).push(item), item);
  for (const n of graph.nodes) topics.set(n.id, put(depth[n.id], { key: n.id, topic: true, prev: [], next: [], y: 0 }));

  const routes = graph.links
    .filter((l) => topics.has(l.source) && topics.has(l.target) && depth[l.target] > depth[l.source])
    .map((l) => {
      const path = [topics.get(l.source)!];
      for (let c = depth[l.source] + 1; c < depth[l.target]; c++) path.push(put(c, { key: `${l.source}>${l.target}@${c}`, topic: false, prev: [], next: [], y: 0 }));
      path.push(topics.get(l.target)!);
      for (let i = 1; i < path.length; i++) {
        path[i - 1].next.push(path[i]);
        path[i].prev.push(path[i - 1]);
      }
      return { l, path };
    });

  order(columns);
  settle(columns);
  straighten(columns, routes.map((r) => r.path));

  const ys = columns.flat().map((i) => i.y);
  const midY = ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0;
  const midX = ((columns.length - 1) * COLUMN) / 2;
  const x = (col: number) => col * COLUMN - midX || 0;
  const y = (i: Item) => i.y - midY || 0;

  // Each source gets its own lane for turning in the space after its column, so different wires don't overlap.
  const lanes = columns.map((col) => {
    const turning = col.filter((i) => i.next.some((n) => Math.abs(n.y - i.y) > 1e-6));
    return new Map(turning.map((i, k) => [i, COLUMN * (0.32 + (0.36 * (k + 1)) / (turning.length + 1))]));
  });

  const at: Record<string, Point> = {};
  for (const n of graph.nodes) at[n.id] = { x: x(depth[n.id]), y: y(topics.get(n.id)!) };
  const wires = routes.map(({ l, path }) => {
    const points: Point[] = [at[l.source]];
    for (let i = 1; i < path.length; i++) {
      const col = depth[l.source] + i - 1;
      const [a, b] = [path[i - 1], path[i]];
      const lane = lanes[col].get(a);
      if (lane !== undefined && Math.abs(a.y - b.y) > 1e-6) points.push({ x: x(col) + lane, y: y(a) }, { x: x(col) + lane, y: y(b) });
    }
    points.push(at[l.target]);
    return { source: l.source, target: l.target, points };
  });
  return { at, wires };
}

function crossings(columns: Item[][]): number {
  let total = 0;
  for (let c = 0; c + 1 < columns.length; c++) {
    const rank = new Map(columns[c + 1].map((i, k) => [i, k]));
    const ends = columns[c].flatMap((i, a) => i.next.map((n) => [a, rank.get(n)!]));
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) if ((ends[i][0] - ends[j][0]) * (ends[i][1] - ends[j][1]) < 0) total++;
  }
  return total;
}

/** Sweep back and forth, putting each item near the middle of what it connects to; keep the order with fewest crossings. */
function order(columns: Item[][]): void {
  let best = columns.map((c) => [...c]);
  let fewest = crossings(columns);
  for (let sweep = 0; sweep < 12 && fewest > 0; sweep++) {
    const forward = sweep % 2 === 0;
    const range = columns.map((_, i) => i);
    for (const c of forward ? range.slice(1) : range.slice(0, -1).reverse()) {
      const rank = new Map(columns[forward ? c - 1 : c + 1].map((i, k) => [i, k]));
      const place = new Map(columns[c].map((i, k) => {
        const near = (forward ? i.prev : i.next).map((n) => rank.get(n)!);
        return [i, near.length ? near.reduce((s, v) => s + v, 0) / near.length : k] as const;
      }));
      columns[c].sort((a, b) => place.get(a)! - place.get(b)!);
    }
    const now = crossings(columns);
    if (now < fewest) {
      fewest = now;
      best = columns.map((c) => [...c]);
    }
  }
  best.forEach((c, i) => (columns[i] = c));
}

/**
 * A wire that crosses several columns runs at one height the whole way: the free height closest to its two ends.
 * The longest wires choose first. If nothing is free, the wire keeps the slots it already has.
 */
function straighten(columns: Item[][], paths: Item[][]): void {
  const columnOf = new Map(columns.flatMap((col) => col.map((i) => [i, col] as const)));
  const long = paths.filter((p) => p.length > 3).sort((a, b) => b.length - a.length);
  const waiting = new Set(long.flatMap((p) => p.slice(1, -1)));
  for (const path of long) {
    const slots = path.slice(1, -1);
    const free = (y: number) =>
      slots.every((s) => columnOf.get(s)!.every((o) => o === s || waiting.has(o) || Math.abs(o.y - y) >= (o.topic ? GAP / 2 : WIRE_GAP / 2)));
    const want = (path[0].y + path[path.length - 1].y + slots.reduce((sum, s) => sum + s.y, 0)) / path.length;
    for (let step = 0; step < 400; step++) {
      const y = want + (step % 2 ? 1 : -1) * Math.ceil(step / 2);
      if (!free(y)) continue;
      slots.forEach((s) => (s.y = y));
      break;
    }
    slots.forEach((s) => waiting.delete(s));
  }
}

/** Heights: pull each item level with its neighbours, then restore the order and the room between them. */
function settle(columns: Item[][]): void {
  const room = (a: Item, b: Item) => (a.topic && b.topic ? GAP : a.topic || b.topic ? GAP / 2 + 2 : WIRE_GAP);
  const space = (col: Item[], want: number[]) => {
    const ys = [...want];
    for (let i = 1; i < col.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + room(col[i - 1], col[i]));
    // Two topics with only wires between them still need a full gap.
    let last = -1;
    for (let i = 0; i < col.length; i++) {
      if (!col[i].topic) continue;
      if (last >= 0 && ys[i] - ys[last] < GAP) {
        const push = GAP - (ys[i] - ys[last]);
        for (let j = i; j < col.length; j++) ys[j] += push;
      }
      last = i;
    }
    const shift = col.reduce((s, _, i) => s + want[i] - ys[i], 0) / Math.max(1, col.length);
    col.forEach((item, i) => (item.y = ys[i] + shift));
  };
  for (const col of columns) space(col, col.map(() => 0));
  for (let pass = 0; pass < 24; pass++) {
    for (const col of pass % 2 ? [...columns].reverse() : columns) {
      space(col, col.map((i) => {
        const near = [...i.prev, ...i.next];
        return near.length ? near.reduce((s, n) => s + n.y, 0) / near.length : i.y;
      }));
    }
  }
}
