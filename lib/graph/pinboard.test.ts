import { describe, expect, it } from "vitest";
import { demoGraph } from "@/lib/demo/calculus";
import { depths } from "./dag";
import { boardHeight, pinboard } from "./pinboard";
import type { Graph } from "./types";

const card = { w: 150, h: 102 };
const sizes = [{ width: 860, card }, { width: 350, card: { w: 104, h: 84 } }];
const make = (ids: string[], links: [string, string][]): Graph => ({
  nodes: ids.map((id) => ({ id, name: id, summary: "", pages: [], fromNotes: true })),
  links: links.map(([source, target]) => ({ source, target, strength: 1 })),
});

describe("pinboard", () => {
  it.each(sizes)("never puts one card on top of another ($width px)", ({ width, card }) => {
    const { at } = pinboard(demoGraph, width, card);
    const all = Object.values(at);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) >= card.w || Math.abs(a.y - b.y) >= card.h).toBe(true)));
  });

  it.each(sizes)("keeps every card inside the board ($width px)", ({ width, card }) => {
    const { at, height } = pinboard(demoGraph, width, card);
    for (const p of Object.values(at)) {
      expect(p.x - card.w / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + card.w / 2).toBeLessThanOrEqual(width);
      expect(p.y - card.h / 2).toBeGreaterThanOrEqual(0);
      expect(p.y + card.h / 2).toBeLessThanOrEqual(height);
    }
  });

  it("hangs every topic below what it needs", () => {
    const { at } = pinboard(demoGraph, 860, card);
    for (const l of demoGraph.links) expect(at[l.target].y).toBeGreaterThan(at[l.source].y);
  });

  it("gives the same board every time", () => {
    expect(pinboard(demoGraph, 860, card)).toEqual(pinboard(demoGraph, 860, card));
  });

  it("wraps a row that is too wide for the board", () => {
    const ids = Array.from({ length: 9 }, (_, i) => `t${i}`);
    const { at } = pinboard(make([...ids, "end"], [["t0", "end"]]), 350, { w: 104, h: 84 });
    const lowest = Math.max(...ids.map((id) => at[id].y));
    expect(at.end.y).toBeGreaterThan(lowest);
    expect(new Set(ids.map((id) => at[id].y)).size).toBeGreaterThan(1);
  });

  it("copes with one topic, and with none", () => {
    expect(pinboard(make(["a"], []), 300, card).at.a.y).toBe(card.h / 2);
    expect(pinboard(make([], []), 300, card)).toEqual({ at: {}, height: 0 });
  });

  it("puts rows in order of depth", () => {
    const { at } = pinboard(demoGraph, 860, card);
    const depth = depths(demoGraph);
    const ids = Object.keys(at).sort((a, b) => at[a].y - at[b].y);
    ids.slice(1).forEach((id, i) => expect(depth[id]).toBeGreaterThanOrEqual(depth[ids[i]]));
  });

  it.each([4, 8])("lays out the biggest map the AI may make without freezing the page (%i topics a level)", (row) => {
    const nodes = Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, name: `Topic ${i}`, summary: "", pages: [], fromNotes: true }));
    const links = nodes.flatMap((n, i) => (i < row ? [] : [0, 1, 3].map((k) => ({ source: `n${(Math.floor(i / row) - 1) * row + ((i + k) % row)}`, target: n.id, strength: 1 }))));
    const start = performance.now();
    expect(Object.keys(pinboard({ nodes, links }, 1200, { w: 104, h: 70 }).at)).toHaveLength(40);
    expect(performance.now() - start).toBeLessThan(150);
  });
});

describe("boardHeight", () => {
  it.each(sizes)("matches the finished board ($width px)", ({ width, card }) => {
    expect(boardHeight(demoGraph, width, card)).toBe(pinboard(demoGraph, width, card).height);
  });
});
