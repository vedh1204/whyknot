import { describe, expect, it } from "vitest";
import { demoGraph } from "@/lib/demo/calculus";
import { circuit, GAP } from "./circuit";

const big = {
  nodes: Array.from({ length: 36 }, (_, i) => ({ id: `n${i}`, name: `Topic ${i}`, summary: "", pages: [], fromNotes: true })),
  links: Array.from({ length: 36 }, (_, i) => i).flatMap((i) => [i + 5, i + 11].filter((t) => t < 36).map((t) => ({ source: `n${i}`, target: `n${t}`, strength: 0.5 }))),
};

describe.each([["calculus demo", demoGraph], ["36 topics", big]])("circuit layout: %s", (_, g) => {
  const c = circuit(g);
  it("gives every topic a place, each to the right of what it needs", () => {
    expect(Object.keys(c.at)).toHaveLength(g.nodes.length);
    for (const l of g.links) expect(c.at[l.target].x).toBeGreaterThan(c.at[l.source].x);
  });
  it("never puts two topics in the same column closer than a label's room", () => {
    const ids = Object.keys(c.at);
    for (const a of ids) for (const b of ids) if (a < b && c.at[a].x === c.at[b].x) expect(Math.abs(c.at[a].y - c.at[b].y)).toBeGreaterThanOrEqual(GAP - 1e-6);
  });
  it("runs each wire from its topic to the next, moving only straight along or straight up and down", () => {
    expect(c.wires).toHaveLength(g.links.length);
    for (const w of c.wires) {
      expect(w.points[0]).toEqual(c.at[w.source]);
      expect(w.points.at(-1)).toEqual(c.at[w.target]);
      for (let i = 1; i < w.points.length; i++) {
        const [p, q] = [w.points[i - 1], w.points[i]];
        expect(Math.abs(p.x - q.x) < 1e-6 || Math.abs(p.y - q.y) < 1e-6).toBe(true);
      }
    }
  });
  it("never runs a wire through a topic it isn't connected to", () => {
    for (const w of c.wires) for (const [id, n] of Object.entries(c.at)) {
      if (id === w.source || id === w.target) continue;
      for (let i = 1; i < w.points.length; i++) {
        const [p, q] = [w.points[i - 1], w.points[i]];
        const dx = Math.max(Math.min(p.x, q.x) - n.x, 0, n.x - Math.max(p.x, q.x));
        const dy = Math.max(Math.min(p.y, q.y) - n.y, 0, n.y - Math.max(p.y, q.y));
        expect(Math.hypot(dx, dy)).toBeGreaterThan(4);
      }
    }
  });
  it("is the same every time", () => expect(circuit(g)).toEqual(c));
});

it("runs long wires straight instead of climbing in steps", () => {
  const c = circuit(demoGraph);
  for (const w of c.wires) expect(w.points.length, `${w.source} to ${w.target}`).toBeLessThanOrEqual(6);
});

it("handles an empty map and a single topic", () => {
  expect(circuit({ nodes: [], links: [] }).wires).toEqual([]);
  expect(circuit({ nodes: [demoGraph.nodes[0]], links: [] }).at.fractions).toEqual({ x: 0, y: 0 });
});
