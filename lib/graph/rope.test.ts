import { describe, expect, it } from "vitest";
import { Rope, mend } from "./rope";

const settle = (r: Rope, seconds = 8) => {
  for (let i = 0; i < seconds * 60; i++) r.step(1 / 60);
  return r;
};
const end = (r: Rope) => r.points[r.points.length - 1];

describe("Rope", () => {
  it("sags between two pins and stays tied to both", () => {
    const r = settle(new Rope({ x: 0, y: 0 }, { x: 100, y: 0 }, 108));
    expect(r.points[0]).toMatchObject({ x: 0, y: 0 });
    expect(end(r)).toMatchObject({ x: 100, y: 0 });
    expect(Math.min(...r.points.map((p) => p.y))).toBeLessThan(-8);
  });

  it("hangs straight down when one end is loose", () => {
    const r = settle(new Rope({ x: 50, y: 0 }, null, 40, { x: 90, y: 0 }), 14);
    expect(end(r).x).toBeCloseTo(50, 0);
    expect(end(r).y).toBeLessThan(-37);
  });

  it("comes to rest, so the screen can stop drawing", () => {
    const r = new Rope({ x: 0, y: 0 }, { x: 100, y: -20 }, 110);
    expect(r.still).toBe(false);
    expect(settle(r, 14).still).toBe(true);
  });

  it("mends two loose pieces into one string between both pins", () => {
    const a = settle(new Rope({ x: 0, y: 0 }, null, 40, { x: 30, y: -20 }));
    const b = settle(new Rope({ x: 100, y: 0 }, null, 30, { x: 80, y: -20 }));
    const r = mend(a, b, 104);
    expect(r.points[0]).toMatchObject({ x: 0, y: 0 });
    expect(end(r)).toMatchObject({ x: 100, y: 0 });
    settle(r);
    const length = r.points.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - r.points[i].x, p.y - r.points[i].y), 0);
    expect(length).toBeGreaterThan(100);
    expect(length).toBeLessThan(108);
  });
});
