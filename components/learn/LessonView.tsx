"use client";

import { postAI, type AIPhase, type Report } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";

import { SaveNotice, useSave } from "./SaveNotice";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { LessonOut } from "@/lib/ai/schemas";
import { nextStepAfter } from "@/lib/flow";
import { summarizeChecks, type CheckSummary } from "@/lib/checks";
import { recordOutcome } from "@/app/app/map/[id]/learn-actions";
import { QuestionCard, type QuestionResult } from "./QuestionCard";
import { NextStepBar } from "./NextStepBar";

type Lesson = LessonOut;

async function fetchLesson(mapId: string, nodeId: string, report?: Report): Promise<Lesson> {
  const res = await postAI("/api/ai/lesson", { mapId, nodeId }, report);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Couldn't write the lesson.");
  return body;
}

export function LessonView({ mapId, nodeId, nodeName, target, load = fetchLesson, persist = true, onComplete }: { mapId: string; nodeId: string; nodeName: string; target?: string | null; load?: (mapId: string, nodeId: string, report?: Report) => Promise<Lesson>; persist?: boolean; onComplete?: (checks: CheckSummary) => void }) {
  const { save, retry } = useSave();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<"read" | "check" | "done">("read");
  const [results, setResults] = useState<QuestionResult[]>([]);

  useEffect(() => {
    let cancelled = false;
    load(mapId, nodeId, (p) => { if (!cancelled) setProgress(p); })
      .then((l) => !cancelled && setLesson(l))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't write the lesson."));
    return () => {
      cancelled = true;
    };
  }, [mapId, nodeId, load, attempt]);

  function onCheck(r: QuestionResult) {
    const all = [...results, r];
    setResults(all);
    if (lesson && all.length >= lesson.check.length) {
      setPhase("done");
      const sum = summarizeChecks(all);
      if (persist)
        save(() => recordOutcome({
          mapId,
          nodeId,
          mastery: sum.passed ? "amber" : null,
          ifCurrentIn: ["gap", "untested"],
          misconceptions: all.filter((x) => !x.correct).map((x) => ({ tag: x.chosen.misconceptionTag, text: x.chosen.misconception })),
          session: `Lesson on ${nodeName}: ${sum.right}/${sum.total} checks right, ${sum.sure} sure`,
        }));
    }
  }

  if (error)
    return (
      <div role="alert" className="card p-6 grid gap-3 max-w-2xl">
        <p className="font-semibold">{error}</p>
        <button className="btn btn-soft justify-self-start" onClick={() => { setProgress(undefined); setError(null); setAttempt((a) => a + 1); }}><RotateCcw size={16} aria-hidden /> Try again</button>
        {persist && <StudyBackup mapId={mapId} nodeId={nodeId} mode="lesson" />}
      </div>
    );
  if (!lesson)
    return (
      <AIWait phase={progress} label={`Writing a lesson on ${nodeName} from your notes…`} />
    );

  const sum = summarizeChecks(results);
  const unsureRight = sum.right - sum.sure;
  return (
    <div className="grid max-w-3xl gap-8">
      <SaveNotice retry={retry} />
      <article className="print-card ruled mt-3 pb-8 pr-5 pt-8 text-[1.0625rem] sm:pr-10">
        <section aria-labelledby="key-h">
          <h2 id="key-h" className="font-body text-base font-semibold leading-8 tracking-normal text-muted">The key idea</h2>
          <p className="font-display text-[1.6rem] font-extrabold leading-8 tracking-[-0.03em]">{lesson.keyIdea}</p>
        </section>
        <section className="mt-8 grid gap-8" aria-label="Explanation">
          {lesson.explanation.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        </section>
        <section className="mt-8" aria-labelledby="ex-h">
          <h2 id="ex-h" className="text-2xl font-extrabold leading-8">Worked example</h2>
          <ol className="font-hand text-[1.2rem] font-medium">
            {lesson.workedExample.split("\n").filter((l) => l.trim()).map((l, i) => (
              <li key={i} className="flex gap-3"><span className="w-5 shrink-0 text-muted">{i + 1}.</span><span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{l.replace(/^\s*(step\s*)?\d+[.):]\s*/i, "")}</span></li>
            ))}
          </ol>
        </section>
        {lesson.cites.length > 0 && <p className="mt-8 text-muted">From page {lesson.cites.join(", ")} of your notes</p>}
      </article>

      {phase === "read" && <button className="btn btn-primary min-h-14 justify-self-start px-8 text-lg" onClick={() => setPhase("check")}>Check me on this</button>}
      {phase === "check" && lesson.check[results.length] && (
        <QuestionCard key={results.length} label={`Quick check ${results.length + 1} of ${lesson.check.length}`} question={lesson.check[results.length]} onDone={onCheck} />
      )}
      {phase === "done" && (
        <>
          <div role="status">
            <p className="font-display text-[clamp(2rem,4vw,3rem)] font-extrabold leading-none tracking-[-0.04em]">{sum.right} of {sum.total} right</p>
            {unsureRight > 0 && <p className="mt-3 text-lg font-semibold">You got {unsureRight === 1 ? "one" : unsureRight} of them right without being sure.</p>}
            <p className="mt-3 max-w-[60ch] text-lg">{sum.passed ? (onComplete ? "Good. Now see if it holds up." : "Good. Now explain it to a classmate in your own words.") : "Not there yet. Read the page again and retry the checks, or carry on and see what the next step finds."}</p>
            <div className="mt-6 flex flex-wrap gap-3 empty:hidden">
              {onComplete && <button className="btn btn-primary" onClick={() => onComplete(sum)}>Continue</button>}
              {!sum.passed && <button className="btn btn-soft" onClick={() => { setResults([]); setPhase("read"); }}><RotateCcw size={16} aria-hidden /> Read again</button>}
            </div>
          </div>
          {sum.passed && !onComplete && <NextStepBar mapId={mapId} step={nextStepAfter({ kind: "lesson", nodeId })} nodeName={nodeName} target={target} note="If you can explain it, you know it." />}
        </>
      )}
    </div>
  );
}
