import { describe, expect, it } from "vitest";
import { drawingFor } from "./doodles";

describe("drawingFor", () => {
  it("uses a topic's own drawing first", () => {
    expect(drawingFor("chain-rule", "Chain rule")).toBe("chain-rule");
  });
  it("finds a drawing from the words in an AI-made topic's name", () => {
    expect(drawingFor("n4", "Adding fractions with unlike denominators")).toBe("fractions");
    expect(drawingFor("n5", "Cell membrane")).toBe("cell");
    expect(drawingFor("n6", "Newton's second law: force and acceleration")).toBe("force");
    expect(drawingFor("n7", "Causes of World War I")).toBe("timeline");
    expect(drawingFor("n8", "Binary search trees")).toBe("tree");
  });
  it("matches whole words only", () => {
    expect(drawingFor("n1", "Excellent warranties")).toMatch(/^note/);
  });
  it("gives other topics a page of notes, the same one every time and not all alike", () => {
    const names = Array.from({ length: 12 }, (_, i) => drawingFor(`n${i}`, "Zzz"));
    expect(names.every((n) => n.startsWith("note"))).toBe(true);
    expect(new Set(names).size).toBeGreaterThan(2);
    expect(drawingFor("n3", "Zzz")).toBe(names[3]);
  });
});
