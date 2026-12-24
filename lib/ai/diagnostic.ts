import { AIError, aiBudget, callJSON, readCache } from "./client";
import { loadNodeContext, loadSharedContext } from "./context";
import { once, operationKey } from "./once";
import type { Report } from "./progress";
import { DIAGNOSTIC_SYSTEM, diagnosticUserText } from "./prompts/diagnostic";
import { DiagnosticSchema } from "./schemas";
import { classMapFor } from "@/lib/db/classes";
import { isRepeatMisconception, tidyMCQ, type MCQ } from "@/lib/rootcause/mcq";

type Ask = {
  userId: string;
  mapId: string;
  nodeId: string;
  round: number;
  backup: boolean;
  signal?: AbortSignal;
  report?: Report;
  /** How often, and for how long, to wait while a classmate's request writes the questions. */
  pollMs?: number;
  waitMs?: number;
};
const TTL_H = 24 * 3;

/**
 * Two questions on one concept, plus which of this student's past misconceptions they bring back. Null if the
 * concept isn't on the student's map. A class shares one set per concept and round. A student who has already
 * slipped on this concept gets questions of their own, aimed at that slip.
 */
export async function diagnosticFor(ask: Ask): Promise<{ main: MCQ; followUp: MCQ; repeatTags: string[] } | null> {
  const budget = aiBudget(ask.signal, false, ask.backup);
  const own = await loadNodeContext(ask.mapId, ask.nodeId);
  if (!own) return null;

  const source = own.memories.length ? null : await classMapFor(ask.mapId);
  // From the teacher's map, never the student's copy: students can edit theirs, and classmates would get the result.
  const shared = source ? await loadSharedContext(source, ask.nodeId) : null;
  const out = shared
    ? await writeOnce(ask, `diag:v1:class:${source}:${ask.nodeId}:${ask.round}`, diagnosticUserText(shared))
    : await callJSON({
        budget,
        report: ask.report,
        userId: ask.userId,
        schema: DiagnosticSchema,
        system: DIAGNOSTIC_SYSTEM,
        parts: [{ text: diagnosticUserText(own) }],
        // Cached per concept and round, so retrying a run soon after gets the same questions, and a new round gets fresh ones.
        cacheKey: `diag:v1:${ask.mapId}:${ask.nodeId}:${ask.round}:${own.memories.length}`,
        cacheTtlH: TTL_H,
      });

  const main = tidyMCQ(out.main, `${ask.userId}:${ask.nodeId}:m`);
  const followUp = tidyMCQ(out.followUp, `${ask.userId}:${ask.nodeId}:f`);
  if (!main || !followUp) throw new AIError("invalid");
  const tags = new Set(out.main.options.concat(out.followUp.options).map((o) => o.misconceptionTag));
  return { main, followUp, repeatTags: [...tags].filter((t) => isRepeatMisconception(t, own.memoryRows)) };
}

/** One request writes the questions; classmates who ask meanwhile, on this server or another, wait for them. */
async function writeOnce(ask: Ask, cacheKey: string, text: string) {
  const { pollMs = 1500, waitMs = 90_000 } = ask;
  const until = Date.now() + waitMs;
  for (;;) {
    if (ask.signal?.aborted) throw new AIError("cancelled");
    const ready = await readCache(cacheKey, DiagnosticSchema);
    if (ready) return ready;
    let mine = false;
    try {
      return await once(operationKey("class", "diagnostic", [cacheKey, ask.backup]), () => {
        mine = true;
        return callJSON({
          // No signal: classmates may be waiting on this, so one student leaving mustn't stop it.
          budget: aiBudget(undefined, false, ask.backup),
          report: ask.report,
          userId: ask.userId,
          schema: DiagnosticSchema,
          system: DIAGNOSTIC_SYSTEM,
          parts: [{ text }],
          cacheKey,
          cacheTtlH: TTL_H,
        });
      });
    } catch (e) {
      // Still being written, or the classmate writing them has no requests left today: wait, then look again.
      if (mine || !(e instanceof AIError) || (e.code !== "pending" && e.code !== "limit")) throw e;
      if (Date.now() + pollMs > until) throw new AIError("busy");
      ask.report?.("generating");
      await new Promise((r) => setTimeout(r, pollMs));
    }
  }
}
