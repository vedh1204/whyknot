import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The app was renamed from Rootmap to Backtrack on 16 Dec 2026, then to WhyKnot on 26 Dec 2026.
// Breaks if any page, component, library file, database file or project config still says an old name.
const folders = ["app", "components", "lib", "supabase"];
const configs = ["package.json", "package-lock.json", "next.config.ts", "proxy.ts", "README.md", ".claude/launch.json"];

const files = [
  ...folders.flatMap((folder) =>
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((d) => d.isFile() && /\.(tsx?|css|sql|mjs|json)$/.test(d.name) && d.name !== "name.test.ts")
      .map((d) => join(d.parentPath, d.name)),
  ),
  ...configs,
];

describe("the app's name", () => {
  it("checks a real set of files", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it("is WhyKnot everywhere: no page, component, database file or config still uses an old name", () => {
    // The README credits Backtrack as the project this one grew out of, so that one line is allowed.
    const text = (f: string) => readFileSync(f, "utf8").split("\n").filter((l) => !l.includes("grew out of")).join("\n");
    const left = files.filter((f) => /root ?map|back ?track/i.test(text(f)));
    expect(left).toEqual([]);
  });

  it("says in the README which project it grew out of", () => {
    expect(readFileSync("README.md", "utf8")).toMatch(/grew out of .*Backtrack/);
  });
});
