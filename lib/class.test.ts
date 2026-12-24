import { describe, expect, it } from "vitest";
import { classSummary, headline, MIN_FINISHED, normaliseCode, type Member } from "./class";
import type { Graph, Mastery } from "./graph/types";
import { sampleClass } from "./demo/class";
import { demoGraph } from "./demo/calculus";

const n = (id: string) => ({ id, name: id, summary: "", pages: [], fromNotes: true });
// fractions → slope → rate; graphs → slope
const graph: Graph = {
  nodes: ["fractions", "graphs", "slope", "rate"].map(n),
  links: [["fractions", "slope"], ["graphs", "slope"], ["slope", "rate"]].map(([source, target]) => ({ source, target, strength: 1 })),
};
const member = (root: string | null, mastery: Record<string, Mastery>, target = "slope", finished = true): Member => ({ target, root, finished, mastery });
const stuck = () => member("fractions", { slope: "gap", fractions: "gap", graphs: "green" });
const fine = () => member(null, { slope: "green" });

describe("classSummary", () => {
  it("says nothing about topics until enough students have finished", () => {
    const s = classSummary(graph, [stuck(), stuck(), member("graphs", { graphs: "gap" }, "slope", false)]);
    expect(MIN_FINISHED).toBe(3);
    expect(s).toEqual({ joined: 3, finished: 2, ready: false, shared: [], clear: 0, tally: {}, mastery: {} });
  });

  it("ranks the shared gaps and says what those students were stuck on", () => {
    const s = classSummary(graph, [stuck(), stuck(), member("fractions", { rate: "gap", fractions: "gap" }, "rate"), member("graphs", { slope: "gap", graphs: "gap" }), fine()]);
    expect(s).toMatchObject({ joined: 5, finished: 5, ready: true, clear: 1 });
    expect(s.shared.map((x) => [x.id, x.found, x.fixed])).toEqual([["fractions", 3, 0], ["graphs", 1, 0]]);
    expect(s.shared[0].targets).toEqual([{ id: "slope", count: 2 }, { id: "rate", count: 1 }]);
  });

  it("puts the more basic topic first when two gaps are equally common", () => {
    const s = classSummary(graph, [member("slope", { slope: "gap" }), member("graphs", { graphs: "gap" }), fine()]);
    expect(s.shared.map((x) => x.id)).toEqual(["graphs", "slope"]);
  });

  it("counts a gap as fixed only once the student understands it", () => {
    const now = (m: Mastery) => member("fractions", { fractions: m });
    const s = classSummary(graph, [now("gap"), now("amber"), now("green"), member("fractions", {})]);
    expect(s.shared[0]).toMatchObject({ found: 4, fixed: 1 });
  });

  it("puts gaps that are still open above ones the class has fixed", () => {
    const done = () => member("graphs", { graphs: "green" });
    const s = classSummary(graph, [done(), done(), done(), stuck()]);
    expect(s.shared.map((x) => x.id)).toEqual(["fractions", "graphs"]);
  });

  it("leaves unfinished students out of every count except how many joined", () => {
    const s = classSummary(graph, [stuck(), stuck(), stuck(), member("graphs", { graphs: "gap" }, "slope", false)]);
    expect(s).toMatchObject({ joined: 4, finished: 3 });
    expect(s.shared.map((x) => x.id)).toEqual(["fractions"]);
    expect(s.tally.graphs).toEqual({ gap: 0, shaky: 0, understood: 3 });
  });

  it("tears a card when a quarter of the class, and at least two students, have a gap there", () => {
    const seven = (k: number) => [...Array.from({ length: k }, stuck), ...Array.from({ length: 8 - k }, fine)];
    expect(classSummary(graph, seven(1)).mastery.fractions).toBe("amber");
    expect(classSummary(graph, seven(2)).mastery.fractions).toBe("gap");
  });

  it("calls a topic understood only when a third of the class was checked on it and two thirds of those got it", () => {
    const at = (understood: number, shaky: number, unchecked: number) =>
      classSummary(graph, [
        ...Array.from({ length: understood }, () => member(null, { graphs: "green" })),
        ...Array.from({ length: shaky }, () => member(null, { graphs: "amber" })),
        ...Array.from({ length: unchecked }, () => member(null, {})),
      ]).mastery.graphs;
    expect(at(2, 1, 0)).toBe("green");
    expect(at(1, 2, 0)).toBe("amber");
    expect(at(1, 0, 5)).toBe("amber");
    expect(at(0, 0, 3)).toBeUndefined();
  });

  it("ignores topics that aren't on the map", () => {
    const s = classSummary(graph, [member("made-up", { "made-up": "gap" }), stuck(), stuck()]);
    expect(s.shared.map((x) => x.id)).toEqual(["fractions"]);
    expect(s.tally["made-up"]).toBeUndefined();
    expect(s.clear).toBe(0);
  });

  it("never passes a student's own record on", () => {
    const s = classSummary(graph, [stuck(), stuck(), stuck()]);
    expect(Object.keys(s).sort()).toEqual(["clear", "finished", "joined", "mastery", "ready", "shared", "tally"]);
  });
});

describe("normaliseCode", () => {
  it("accepts a code however it's typed", () => {
    expect(normaliseCode(" abc 2de ")).toBe("ABC2DE");
    expect(normaliseCode("abc-2de")).toBe("ABC2DE");
  });
  it("refuses anything that can't be a code", () => {
    for (const bad of ["", "ABC", "ABCDEFG", "ABC2D!", "../../x"]) expect(normaliseCode(bad)).toBeNull();
  });
});

describe("the sample class", () => {
  it("only uses topics on the sample map, and shows a clear shared gap", () => {
    const ids = new Set(demoGraph.nodes.map((x) => x.id));
    for (const m of sampleClass) for (const id of [m.target, m.root, ...Object.keys(m.mastery)]) if (id) expect(ids.has(id)).toBe(true);
    const s = classSummary(demoGraph, sampleClass);
    expect(s).toMatchObject({ ready: true, shared: [{ id: "fractions" }, {}, {}] });
  });
});

describe("headline", () => {
  const of = (...members: Member[]) => headline(classSummary(graph, members));
  const fixed = () => member("fractions", { fractions: "green" });
  it("waits until results can be shown", () => {
    expect(of()).toEqual({ kind: "empty" });
    expect(of(stuck(), stuck())).toEqual({ kind: "waiting", more: 1 });
  });
  it("names a gap only when at least two students still have it", () => {
    expect(of(stuck(), stuck(), fixed())).toEqual({ kind: "shared", id: "fractions", open: 2, fixed: 1 });
    expect(of(stuck(), member("graphs", { graphs: "gap" }), fine())).toEqual({ kind: "scattered" });
  });
  it("says so when every gap found has been fixed, and when there were none", () => {
    expect(of(fixed(), fixed(), fine())).toEqual({ kind: "fixed", count: 2 });
    expect(of(fine(), fine(), fine())).toEqual({ kind: "clear" });
  });
});
