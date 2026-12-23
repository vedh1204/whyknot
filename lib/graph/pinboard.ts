import { depths } from "./dag";
import type { Graph } from "./types";

export type Point = { x: number; y: number };
export type Pinboard = { at: Record<string, Point>; height: number };
type Row = { depth: number; ids: string[]; y: number; slots: number[] };

/** Room between cards, as a share of a card's size. */
const ACROSS = 0.09;
const DOWN = 0.3;

const columnsFor = (width: number, card: { w: number }) => Math.max(1, Math.floor((width + card.w * ACROSS) / (card.w * (1 + ACROSS))));

/** The topics in rows, foundations first, and how far down each row sits. */
function rowsOf(graph: Graph, columns: number, card: { h: number }): Row[] {
  const full = card.h * (1 + DOWN);
  const near = full / 2 + 1; // two rows apart is then always clear
  const depth = depths(graph);
  const rows: Row[] = [];
  for (let d = 0, last = Math.max(...Object.values(depth)); d <= last; d++) {
    const ids = graph.nodes.filter((n) => depth[n.id] === d).map((n) => n.id);
    for (let i = 0; i < ids.length; i += columns) rows.push({ depth: d, ids: ids.slice(i, i + columns), y: 0, slots: [] });
  }
  rows.forEach((r, i) => {
    const above = rows[i - 1];
    r.y = above ? above.y + (tight(above, r, columns) ? near : full) : card.h / 2;
  });
  return rows;
}

/** How tall the board comes out with cards this size, without working out where each one goes. */
export function boardHeight(graph: Graph, width: number, card: { w: number; h: number }): number {
  if (!graph.nodes.length) return 0;
  const rows = rowsOf(graph, columnsFor(width, card), card);
  return rows[rows.length - 1].y + card.h / 2;
}

/**
 * Where to pin each topic: foundations along the top, everything else below what it needs. Rows with few topics sit
 * close together, side-stepping each other, the way people really fill a board. Positions are card centres in
 * pixels, measured from the top left. No randomness: the same map always gives the same board.
 */
export function pinboard(graph: Graph, width: number, card: { w: number; h: number }): Pinboard {
  if (!graph.nodes.length) return { at: {}, height: 0 };
  const columns = columnsFor(width, card);
  const x = (slot: number) => (columns === 1 ? width / 2 : card.w / 2 + (slot * (width - card.w)) / (columns - 1));
  const depth = depths(graph);
  const rows = rowsOf(graph, columns, card);
  rows.forEach((r, i) => {
    const above = rows[i - 1];
    // A first arrangement: spread out, missing whatever the row above uses if the two sit close.
    const taken = above && tight(above, r, columns) ? new Set(above.slots) : new Set<number>();
    const free = Array.from({ length: columns }, (_, s) => s).filter((s) => !taken.has(s));
    r.slots = r.ids.map((_, k) => free[Math.floor(((k + 0.5) * free.length) / r.ids.length)]);
  });

  // Plain numbers from here: a big map weighs up thousands of arrangements.
  const ids = rows.flatMap((r) => r.ids);
  const ys = rows.flatMap((r) => r.ids.map(() => r.y));
  const xs = rows.flatMap((r) => r.slots.map(x));
  const index = new Map(ids.map((id, i) => [id, i]));
  const firsts = rows.map((_, i) => rows.slice(0, i).reduce((n, r) => n + r.ids.length, 0));
  const put = (i: number, slots: number[]) => {
    rows[i].slots = slots;
    slots.forEach((s, k) => (xs[firsts[i] + k] = x(s)));
  };
  // Each string, with the cards that hang between its two ends and might hide it.
  const links = graph.links
    .filter((l) => l.source in depth && l.target in depth && depth[l.target] > depth[l.source])
    .map((l) => {
      const [a, b] = [index.get(l.source)!, index.get(l.target)!];
      return { a, b, between: ids.map((_, i) => i).filter((i) => ys[i] > ys[a] && ys[i] < ys[b]) };
    });
  /** Lower is better: short strings that don't disappear behind other cards, and the whole width used. */
  const cost = () => {
    let total = 0;
    for (const { a, b, between } of links) {
      const run = xs[b] - xs[a];
      total += Math.abs(run) / card.w;
      for (const c of between) {
        const cross = xs[a] + (run * (ys[c] - ys[a])) / (ys[b] - ys[a]);
        const hidden = 1 - Math.abs(cross - xs[c]) / (card.w / 2);
        if (hidden > 0) total += 1.2 + hidden;
      }
    }
    // Straight up-and-down runs hide the string behind the cards, so a repeat of the same slot costs a little.
    rows.forEach((r, i) => {
      if (rows[i - 2]?.slots.some((s) => r.slots.includes(s))) total += 0.45;
      if (rows[i - 1]?.slots.some((s) => r.slots.includes(s))) total += 0.3;
    });
    return total;
  };

  let best = cost();
  for (let pass = 0; pass < 8; pass++) {
    let better = false;
    rows.forEach((r, i) => {
      const barred = new Set([rows[i - 1], rows[i + 1]].flatMap((o) => (o && tight(o, r, columns) ? o.slots : [])));
      let keep = r.slots;
      for (const slots of arrangements(r.slots, columns, barred)) {
        put(i, slots);
        const now = cost();
        if (now < best - 1e-9) [best, keep, better] = [now, slots, true];
      }
      put(i, keep);
    });
    if (!better) break;
  }
  return { at: Object.fromEntries(ids.map((id, i) => [id, { x: xs[i], y: ys[i] }])), height: rows[rows.length - 1].y + card.h / 2 };
}

/** Two neighbouring rows can overlap in height when there are enough columns for all their cards. */
const tight = (a: Row, b: Row, columns: number) => a.ids.length + b.ids.length <= columns;

const ENOUGH = 400;

/**
 * Column orders worth trying for one row. A short list is tried in full. When there are too many ways, only single
 * moves and swaps from where the cards are now, which the passes above repeat until nothing improves.
 */
function arrangements(now: number[], columns: number, barred: Set<number>): number[][] {
  const n = now.length;
  const free = Array.from({ length: columns }, (_, s) => s).filter((s) => !barred.has(s));
  let ways = 1;
  for (let k = 0; k < n; k++) ways *= free.length - k;
  const out: number[][] = [];
  if (n >= 5 || ways > ENOUGH) {
    now.forEach((from, k) => {
      for (const s of free) {
        if (s === from) continue;
        const other = now.indexOf(s);
        out.push(now.map((v, i) => (i === k ? s : i === other ? from : v)));
      }
    });
    return out;
  }
  const pick = (so: number[]) => {
    if (so.length === n) return void out.push(so);
    for (const s of free) if (!so.includes(s)) pick([...so, s]);
  };
  pick([]);
  return out;
}
