import { beforeEach, describe, expect, it, vi } from "vitest";
import { AIError, setAIDepsForTests, type AIDeps } from "./client";

// Two students' copies of the teacher's map, and one map that isn't in any class.
const SOURCE: Record<string, string> = { "copy-1": "teacher", "copy-2": "teacher", "copy-3": "teacher" };
const past: Record<string, { text: string; weight: number }[]> = {};
const notes: Record<string, string> = {};
const context = (mapId: string) => {
  const rows = past[mapId] ?? [];
  return { map: {}, node: { id: "slope", name: "Slope", summary: "", pages: [1], fromNotes: true }, prerequisites: [], pageText: notes[mapId] ?? "clean notes", memories: rows.map((r) => r.text), memoryRows: rows };
};
vi.mock("./context", () => ({
  loadNodeContext: async (mapId: string) => context(mapId),
  loadSharedContext: async (mapId: string) => ({ ...context(mapId), memories: [], memoryRows: [] }),
}));
vi.mock("@/lib/db/classes", () => ({ classMapFor: async (mapId: string) => SOURCE[mapId] ?? null }));

// The database's lock: a second server asking for the same work is told it's already running.
const running = new Set<string>();
vi.mock("./once", () => ({
  operationKey: (...a: unknown[]) => JSON.stringify(a),
  once: async (key: string, work: () => Promise<unknown>) => {
    if (running.has(key)) throw new AIError("pending");
    running.add(key);
    try { return await work(); } finally { running.delete(key); }
  },
}));

const { diagnosticFor } = await import("./diagnostic");

const mcq = (prompt: string) => ({
  prompt,
  explanation: "Because.",
  options: [
    { text: "right", correct: true, misconceptionTag: "", misconception: "" },
    { text: "upside down", correct: false, misconceptionTag: "inverted", misconception: "Divides run by rise." },
    { text: "added", correct: false, misconceptionTag: "adds", misconception: "Adds them." },
  ],
});

let prompts: string[];
let cache: Map<string, unknown>;
let usage: Map<string, number>;
let fail: (Error | null)[];
beforeEach(() => {
  for (const o of [past, notes]) for (const k of Object.keys(o)) delete o[k];
  prompts = []; cache = new Map(); usage = new Map(); fail = [];
  const deps: AIDeps = {
    models: ["m"],
    sleep: async () => {},
    generate: async (req) => {
      prompts.push((req.parts[0] as { text: string }).text);
      const n = prompts.length;
      await new Promise((r) => setTimeout(r, 15));
      const e = fail.shift();
      if (e) throw e;
      return { text: JSON.stringify({ main: mcq(`main ${n}`), followUp: mcq(`follow-up ${n}`) }) };
    },
    store: {
      bump: async (u) => { usage.set(u, (usage.get(u) ?? 0) + 1); return usage.get(u)!; },
      isGuest: async () => true,
      cacheGet: async (k) => cache.get(k),
      cacheSet: async (k, v) => void cache.set(k, v),
    },
  };
  setAIDepsForTests(deps);
});

const ask = (userId: string, mapId: string, round = 0) => diagnosticFor({ userId, mapId, nodeId: "slope", round, backup: false, pollMs: 5 });

describe("diagnosticFor", () => {
  it("writes a topic's questions once for a whole class starting together", async () => {
    const all = await Promise.all(Array.from({ length: 28 }, (_, i) => ask(`student-${i}`, `copy-${(i % 3) + 1}`)));
    expect(prompts).toHaveLength(1);
    expect(new Set(all.map((q) => q!.main.prompt))).toEqual(new Set(["main 1"]));
    expect([...usage.values()]).toEqual([1]);
  });

  it("gives each new round its own questions", async () => {
    expect((await ask("a", "copy-1", 0))!.main.prompt).toBe("main 1");
    expect((await ask("a", "copy-1", 1))!.main.prompt).toBe("main 2");
    expect((await ask("b", "copy-2", 1))!.main.prompt).toBe("main 2");
  });

  it("keeps a student's own mistakes out of the class's questions", async () => {
    past["copy-1"] = [{ text: "[inverted] Divides run by rise.", weight: 2 }];
    const mine = await ask("a", "copy-1");
    expect(prompts[0]).toContain("Divides run by rise");
    expect(mine!.repeatTags).toEqual(["inverted"]);
    const theirs = await ask("b", "copy-2");
    expect(prompts).toHaveLength(2);
    expect(prompts[1]).not.toContain("Divides run by rise");
    expect(theirs!.repeatTags).toEqual([]);
  });

  it("writes class questions from the teacher's notes, so an edited copy can't change them", async () => {
    notes["copy-1"] = "tampered";
    notes.teacher = "the teacher's notes";
    await ask("a", "copy-1");
    expect(prompts[0]).toContain("the teacher's notes");
    expect(prompts[0]).not.toContain("tampered");
  });

  it("shares nothing between maps that aren't in a class", async () => {
    await ask("a", "own-1");
    await ask("b", "own-2");
    expect(prompts).toHaveLength(2);
  });

  it("lets the next student take over when the first one has used up their daily limit", async () => {
    usage.set("spent", 50);
    const [first, second] = await Promise.allSettled([ask("spent", "copy-1"), ask("fresh", "copy-2")]);
    expect(first).toMatchObject({ status: "rejected", reason: { code: "limit" } });
    expect(second).toMatchObject({ status: "fulfilled" });
  });

  it("says the AI is busy, not that another tab is open, when the wait runs out", async () => {
    const stuck = new Promise(() => {});
    setAIDepsForTests({ models: ["m"], sleep: async () => {}, generate: () => stuck as never, store: { bump: async () => 1, isGuest: async () => true, cacheGet: async () => undefined, cacheSet: async () => {} } });
    void ask("a", "copy-1").catch(() => {});
    await new Promise((r) => setTimeout(r, 5));
    await expect(diagnosticFor({ userId: "b", mapId: "copy-2", nodeId: "slope", round: 0, backup: false, pollMs: 5, waitMs: 30 })).rejects.toMatchObject({ code: "busy" });
    running.clear();
  });
});
