import { depths } from "./dag";
import type { Graph } from "./types";

export type Point = { x: number; y: number };
export type Pinboard = { at: Record<string, Point>; height: number };
type Row = { depth: number; ids: string[]; y: number; slots: number[] };

/** Room between cards, as a share of a card's size. */
const ACROSS = 0.09;
const DOWN = 0.3;

/**
 * Where to pin each topic: foundations along the top, everything else below what it needs. Rows with few topics sit
 * close together, side-stepping each other, the way people really fill a board. Positions are card centres in
 * pixels, measured from the top left. No randomness: the same map always gives the same board.
 */
export function pinboard(graph: Graph, width: number, card: { w: number; h: number }): Pinboard {
  if (!graph.nodes.length) return { at: {}, height: 0 };
  const columns = Math.max(1, Math.floor((width + card.w * ACROSS) / (card.w * (1 + ACROSS))));
  const x = (slot: number) => (columns === 1 ? width / 2 : card.w / 2 + (slot * (width - card.w)) / (columns - 1));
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
    // A first arrangement: spread out, missing whatever the row above uses if the two sit close.
    const taken = above && tight(above, r, columns) ? new Set(above.slots) : new Set<number>();
    const free = Array.from({ length: columns }, (_, s) => s).filter((s) => !taken.has(s));
    r.slots = r.ids.map((_, k) => free[Math.floor(((k + 0.5) * free.length) / r.ids.length)]);
  });

  const links = graph.links.filter((l) => l.source in depth && l.target in depth && depth[l.target] > depth[l.source]);
  const place = () => {
    const at: Record<string, Point> = {};
    for (const r of rows) r.ids.forEach((id, k) => (at[id] = { x: x(r.slots[k]), y: r.y }));
    return at;
  };
  /** Lower is better: short strings that don't disappear behind other cards, and the whole width used. */
  const cost = () => {
    const at = place();
    let total = 0;
    for (const l of links) {
      const [a, b] = [at[l.source], at[l.target]];
      total += Math.abs(a.x - b.x) / card.w;
      for (const id in at) {
        const c = at[id];
        if (id === l.source || id === l.target || c.y <= a.y || c.y >= b.y) continue;
        const cross = a.x + ((b.x - a.x) * (c.y - a.y)) / (b.y - a.y);
        const hidden = 1 - Math.abs(cross - c.x) / (card.w / 2);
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
      for (const slots of arrangements(r.ids.length, columns, barred)) {
        r.slots = slots;
        const now = cost();
        if (now < best - 1e-9) [best, keep, better] = [now, slots, true];
      }
      r.slots = keep;
    });
    if (!better) break;
  }
  return { at: place(), height: rows[rows.length - 1].y + card.h / 2 };
}

/** Two neighbouring rows can overlap in height when there are enough columns for all their cards. */
const tight = (a: Row, b: Row, columns: number) => a.ids.length + b.ids.length <= columns;

/** Every way of giving `n` cards different columns. Rows of five or more only try each column order once. */
function arrangements(n: number, columns: number, barred: Set<number>): number[][] {
  const out: number[][] = [];
  const free = Array.from({ length: columns }, (_, s) => s).filter((s) => !barred.has(s));
  const pick = (so: number[]) => {
    if (so.length === n) return void out.push(so);
    for (const s of free) if (n < 5 ? !so.includes(s) : s > (so[so.length - 1] ?? -1)) pick([...so, s]);
  };
  pick([]);
  return out;
}
