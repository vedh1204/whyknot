import type { Mastery } from "./graph/types";

export type Verdict = "correct" | "partial" | "wrong";

/** The latest evidence wins: correct → green, partial → amber, wrong → gap. */
export function nextMastery(_prev: Mastery, verdict: Verdict): Mastery {
  return verdict === "correct" ? "green" : verdict === "partial" ? "amber" : "gap";
}

export const MASTERY_LABEL: Record<Mastery, string> = { untested: "Not tested", green: "Understood", amber: "Shaky", gap: "Gap" };
