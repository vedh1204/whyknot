import { describe, expect, it } from "vitest";
import { demoGraph } from "@/lib/demo/calculus";
import { blockedBy, cardStates, powerOf, spread, surge } from "./power";

const stuck = { functions: "green", graphs: "green", algebra: "green", fractions: "gap", slope: "amber" } as const;
const fixed = { ...stuck, fractions: "green" } as const;

describe("power on the map", () => {
  it("lights what's understood, breaks the gap and darkens everything that needs it", () => {
    const p = powerOf(demoGraph, stuck);
    expect(p.graphs).toBe("lit");
    expect(p.fractions).toBe("broken");
    expect(p.slope).toBe("cut");
    expect(p["rate-of-change"]).toBe("cut");
    expect(p["related-rates"]).toBe("cut");
  });
  it("keeps power on for topics that don't need the broken one, without calling them understood", () => {
    const p = powerOf(demoGraph, stuck);
    expect(p.limits).toBe("open");
    expect(p.composition).toBe("open");
  });
  it("opens the blocked topics once the gap is fixed, but only lights the proven ones", () => {
    const p = powerOf(demoGraph, fixed);
    expect(p.fractions).toBe("lit");
    expect(p.slope).toBe("open");
    expect(p["related-rates"]).toBe("open");
    expect(Object.values(p)).not.toContain("cut");
  });
  it("a topic the student already understands stays lit even above a gap", () => {
    expect(powerOf(demoGraph, { ...stuck, secant: "green" }).secant).toBe("lit");
  });
  it("shows a gap above another gap as broken too", () => {
    expect(powerOf(demoGraph, { ...stuck, slope: "gap" }).slope).toBe("broken");
  });
  it("survives a loop in the map", () => {
    const g = { nodes: demoGraph.nodes.slice(0, 2), links: [{ source: "fractions", target: "algebra", strength: 1 }, { source: "algebra", target: "fractions", strength: 1 }] };
    expect(powerOf(g, { fractions: "gap" })).toEqual({ fractions: "broken", algebra: "cut" });
  });
});

describe("blockedBy", () => {
  it("names the deepest gap holding a topic back", () => {
    expect(blockedBy(demoGraph, stuck, "tangent")).toBe("fractions");
    expect(blockedBy(demoGraph, { ...stuck, slope: "gap" }, "tangent")).toBe("fractions");
    expect(blockedBy(demoGraph, stuck, "limits")).toBeNull();
  });
});

describe("surge", () => {
  it("reaches each blocked topic one step after the last thing it was waiting for", () => {
    const s = surge(demoGraph, stuck, fixed);
    expect(s.fractions).toBe(0);
    expect(s.slope).toBe(1);
    expect(s["rate-of-change"]).toBe(2);
    expect(s.derivative).toBe(5);
  });
  it("leaves out topics whose power didn't change", () => {
    const s = surge(demoGraph, stuck, fixed);
    expect(s).not.toHaveProperty("limits");
    expect(s).not.toHaveProperty("graphs");
  });
});

describe("cardStates", () => {
  const g = {
    nodes: ["a", "b", "c"].map((id) => ({ id, name: id, summary: "", pages: [], fromNotes: true })),
    links: [{ source: "a", target: "b", strength: 1 }, { source: "b", target: "c", strength: 1 }],
  };
  it("shows a half-understood topic as shaky when nothing under it is broken", () => {
    expect(cardStates(g, { a: "green", b: "amber" })).toEqual({ a: "lit", b: "shaky", c: "open" });
  });
  it("shows it as blocked when something under it is broken", () => {
    expect(cardStates(g, { a: "gap", b: "amber" })).toEqual({ a: "broken", b: "cut", c: "cut" });
  });
});

describe("spread", () => {
  const g = {
    nodes: ["a", "b", "c"].map((id) => ({ id, name: id, summary: "", pages: [], fromNotes: true })),
    links: [{ source: "a", target: "b", strength: 1 }, { source: "b", target: "c", strength: 1 }],
  };
  it("runs up from a new gap, and up from a fix, in the same order", () => {
    expect(spread(g, {}, { a: "gap" })).toEqual({ a: 0, b: 1, c: 2 });
    expect(spread(g, { a: "gap" }, { a: "green" })).toEqual({ a: 0, b: 1, c: 2 });
  });
  it("is empty when nothing breaks or mends", () => {
    expect(spread(g, {}, { a: "green" })).toEqual({});
  });
});
