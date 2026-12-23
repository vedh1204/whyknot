"use client";

import { postAI, type AIPhase, type Report } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";

import { SaveNotice, useSave } from "./SaveNotice";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { nextStepAfter } from "@/lib/flow";
import { recordOutcome } from "@/app/app/map/[id]/learn-actions";
import { MasteredMoment } from "./MasteredMoment";
import { NextStepBar } from "./NextStepBar";

type Round = { roundId: string; problem: string; steps: { id: string; text: string }[]; flawCount: number };
type Fix = { id: string; text: string; misconceptionTag: string; misconception: string; fix: string };
type Graded = { hits: string[]; misses: string[]; falsePicks: string[]; passed: boolean; fixes: Fix[] };
type Api = { create(): Promise<Round>; grade(roundId: string, picked: string[]): Promise<Graded> };

function liveApi(mapId: string, nodeId: string, report?: Report): Api {
  const post = async (body: object) => {
    const res = await postAI("/api/ai/flaw", body, report);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
    return json;
  };
  return { create: () => post({ mode: "create", mapId, nodeId }), grade: (roundId, picked) => post({ mode: "grade", roundId, picked }) };
}

export function FindTheFlaw({ mapId, nodeId, nodeName, target, targetName, opens = [], api, persist = true }: { mapId: string; nodeId: string; nodeName: string; target?: string | null; targetName?: string | null; opens?: string[]; api?: Api; persist?: boolean }) {
  const { save, retry } = useSave();
  const [round, setRound] = useState<Round | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (api ?? liveApi(mapId, nodeId, (p) => { if (!cancelled) setProgress(p); }))
      .create()
      .then((r) => !cancelled && setRound(r))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't write the challenge."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId, nodeId, attempt]);

  async function submit() {
    if (!round) return;
    setBusy(true);
    try {
      const g = await (api ?? liveApi(mapId, nodeId)).grade(round.roundId, picked);
      setGraded(g);
      if (persist)
        save(() => recordOutcome({
          mapId,
          nodeId,
          mastery: g.passed ? "green" : "amber",
          misconceptions: g.fixes.filter((f) => g.misses.includes(f.id)).map((f) => ({ tag: f.misconceptionTag, text: f.misconception })),
          session: `Spot the mistake on ${nodeName}: ${g.passed ? "passed" : "missed something"}`,
        }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't check your answer.");
    } finally {
      setBusy(false);
    }
  }

  if (error)
    return (
      <div role="alert" className="card p-6 grid gap-3 max-w-2xl">
        <p className="font-semibold">{error}</p>
        <button className="btn btn-soft justify-self-start" onClick={() => { setProgress(undefined); setError(null); setRound(null); setGraded(null); setPicked([]); setAttempt((a) => a + 1); }}><RotateCcw size={16} aria-hidden /> Try again</button>
        {persist && <StudyBackup mapId={mapId} nodeId={nodeId} mode="flaw" />}
      </div>
    );
  if (!round)
    return (
      <AIWait phase={progress} label={`Preparing a challenge on ${nodeName}…`} />
    );

  const fixFor = (id: string) => graded?.fixes.find((f) => f.id === id);
  return (
    <div className="grid max-w-3xl gap-7">
      <SaveNotice retry={retry} />
      <p className="max-w-[60ch] text-lg">
        A classmate solved this, and {round.flawCount === 1 ? "one step is wrong" : `${round.flawCount} steps are wrong`}. Mark the {round.flawCount === 1 ? "step" : "steps"} where it goes off.
      </p>
      <section className="print-card ruled mt-2 pb-8 pr-3 pt-8 sm:pr-8" aria-label="Your classmate's page">
        <h2 className="whitespace-pre-wrap font-body text-lg font-bold leading-8 tracking-normal">{round.problem}</h2>
        <ol className="mt-8" aria-label="Solution steps">
          {round.steps.map((s, i) => {
            const on = picked.includes(s.id);
            const g = graded ? (graded.hits.includes(s.id) ? "hit" : graded.misses.includes(s.id) ? "miss" : graded.falsePicks.includes(s.id) ? "false" : "ok") : null;
            const fix = fixFor(s.id);
            return (
              <li key={s.id}>
                <button
                  disabled={Boolean(graded)}
                  aria-pressed={on}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                  className={`flex min-h-12 w-full gap-3 rounded-[2px] px-2 py-2 text-left font-hand text-[1.25rem] font-medium leading-8 ${
                    g === "hit" ? "bg-lit" : g === "miss" ? "bg-broken" : on ? "bg-tape" : graded ? "" : "hover:bg-[#e6eefbcc]"
                  }`}
                >
                  <span className="w-6 shrink-0 text-muted" aria-hidden>{i + 1}.</span>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{s.text}</span>
                </button>
                {g && g !== "ok" && (
                  <div className="bg-card px-2 py-2 pl-11">
                    <p className="font-bold">{g === "hit" ? "Caught it." : g === "miss" ? "You missed this one." : "This step was fine."}</p>
                    {fix && <p>It should be <strong>{fix.fix}</strong></p>}
                    {fix && <p className="text-muted">The mistake comes from thinking: {fix.misconception}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      {!graded ? (
        <button className="btn btn-primary min-h-14 justify-self-start px-8 text-lg" disabled={busy || picked.length === 0} onClick={submit}>
          {busy ? "Checking…" : picked.length ? `Check my ${picked.length === 1 ? "pick" : "picks"}` : "Mark a step first"}
        </button>
      ) : (
        <>
          {graded.passed ? (
            <MasteredMoment nodeName={nodeName} opens={opens} target={targetName} />
          ) : (
            <p className="font-display text-3xl font-extrabold tracking-[-0.03em]" role="status">Not quite. The fixes are on the page.</p>
          )}
          {(() => {
            const step = nextStepAfter({ kind: "flaw", nodeId, passed: graded.passed, target });
            return (
              <NextStepBar
                mapId={mapId}
                step={step}
                nodeName={step.feature === "retest" ? targetName ?? nodeName : nodeName}
                target={target}
                note={
                  !graded.passed
                    ? "Let's go over the idea once more."
                    : step.feature === "retest"
                      ? `${nodeName} is fixed and will be checked again tomorrow. Now see if ${targetName ?? "the original topic"} makes sense.`
                      : "It's now marked understood. Backtrack will check it again tomorrow so it sticks."
                }
              />
            );
          })()}
        </>
      )}
    </div>
  );
}
