"use client";

import { postAI, type AIPhase, type Report } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";

import { SaveNotice, useSave } from "./SaveNotice";
import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import type { MCQOut as MCQ } from "@/lib/ai/schemas";
import { INTERVALS } from "@/lib/retention";
import { submitReview } from "@/app/app/review/actions";
import type { DueReview } from "@/lib/db/reviews";
import { QuestionCard, type QuestionResult } from "./QuestionCard";

async function fetchReview(r: DueReview, report?: Report): Promise<MCQ> {
  const res = await postAI("/api/ai/review", { mapId: r.mapId, nodeId: r.nodeId, step: r.step }, report);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Couldn't load the check.");
  return body.question;
}

/** Works through due retention checks one question at a time. Guessing counts as not remembered. */
export function ReviewRunner({ due, load = fetchReview, persist = true }: { due: DueReview[]; load?: (r: DueReview, report?: Report) => Promise<MCQ>; persist?: boolean }) {
  const { save, retry } = useSave();
  const [i, setI] = useState(0);
  const [question, setQuestion] = useState<MCQ | null>(null);
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<{ name: string; ok: boolean; nextDays: number }[]>([]);
  const current = due[i];

  useEffect(() => {
    if (!current) return;
    let cancelled = false;
    load(current, (p) => { if (!cancelled) setProgress(p); })
      .then((q) => !cancelled && setQuestion(q))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't load the check."));
    return () => {
      cancelled = true;
    };
  }, [current, load, attempt]);

  function onDone(r: QuestionResult) {
    const ok = r.correct && r.confidence !== "guess";
    const nextDays = ok ? INTERVALS[Math.min(current.step + 1, INTERVALS.length - 1)] : INTERVALS[0];
    setResults((rs) => [...rs, { name: current.name, ok, nextDays }]);
    if (persist)
      save(() => submitReview({ mapId: current.mapId, nodeId: current.nodeId, ok, misconception: r.correct ? undefined : { tag: r.chosen.misconceptionTag, text: r.chosen.misconception } }));
    setProgress(undefined);
    setQuestion(null);
    setI((x) => x + 1);
  }

  if (!current)
    return (
      <div className="grid max-w-2xl gap-7">
        <SaveNotice retry={retry} />
        <p role="status" className="font-display text-[clamp(2rem,4vw,3rem)] font-extrabold leading-none tracking-[-0.04em]">{results.filter((r) => r.ok).length} of {results.length} still solid</p>
        <ul className="card divide-y divide-line px-5">
          {results.map((r) => (
            <li key={r.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3.5">
              <span className="flex-1 font-hand text-lg font-semibold">{r.name}</span>
              <span className="text-muted">{r.ok ? `Next check in ${r.nextDays} days` : "Back tomorrow"}</span>
              <span className="state" data-state={r.ok ? "lit" : "shaky"}>{r.ok ? "Solid" : "Slipping"}</span>
            </li>
          ))}
        </ul>
        <Link href="/app" className="btn btn-primary justify-self-start">Back to today</Link>
      </div>
    );

  return (
    <div className="grid max-w-2xl gap-6">
      <SaveNotice retry={retry} />
      <p className="text-muted">Check {i + 1} of {due.length}, from {current.mapTitle}</p>
      {error ? (
        <div role="alert" className="card p-5 grid gap-3">
          <p className="font-semibold">{error}</p>
          <button className="btn btn-soft btn-sm justify-self-start" onClick={() => { setProgress(undefined); setError(null); setAttempt((a) => a + 1); }}><RotateCcw size={16} aria-hidden /> Try again</button>
          {persist && <StudyBackup mapId={current.mapId} nodeId={current.nodeId} mode="review" />}
        </div>
      ) : question ? (
        <QuestionCard key={`${current.nodeId}:${i}`} label={current.name} question={question} onDone={onDone} />
      ) : (
        <AIWait phase={progress} label={`Getting a question on ${current.name}`} />
      )}
    </div>
  );
}
