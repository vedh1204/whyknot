"use client";

import { useId, useState } from "react";
import { Check, X } from "lucide-react";
import type { MCQ } from "@/lib/rootcause/mcq";
import type { Confidence } from "@/lib/rootcause/engine";

export type QuestionResult = { correct: boolean; confidence: Confidence; chosen: MCQ["options"][number] };

const CONF: { id: Confidence; label: string; hint: string }[] = [
  { id: "sure", label: "Sure", hint: "I know this" },
  { id: "unsure", label: "Not sure", hint: "I think so" },
  { id: "guess", label: "Guessing", hint: "No idea" },
];

/**
 * One multiple-choice question. The student picks an answer and says how sure they are,
 * then sees whether it was right and why, and continues.
 */
export function QuestionCard({
  question,
  label,
  askConfidence = true,
  revealAnswer = true,
  onDone,
}: {
  question: MCQ;
  label?: string;
  askConfidence?: boolean;
  revealAnswer?: boolean;
  onDone: (r: QuestionResult) => void;
}) {
  const id = useId();
  const [pick, setPick] = useState<number | null>(null);
  const [conf, setConf] = useState<Confidence | null>(askConfidence ? null : "unsure");
  const [submitted, setSubmitted] = useState(false);
  const chosen = pick === null ? null : question.options[pick];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!chosen || !conf) return;
    if (!revealAnswer) {
      onDone({ correct: chosen.correct, confidence: conf, chosen });
      return;
    }
    setSubmitted(true);
  }

  return (
    <form onSubmit={submit} className="panel-enter grid gap-6">
      {label && <p className="-mb-3 font-semibold text-muted">{label}</p>}
      <fieldset className="grid gap-3" disabled={submitted}>
        <legend className="mb-5 whitespace-pre-line font-display text-[clamp(1.6rem,2.7vw,2.25rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-balance">{question.prompt}</legend>
        {question.options.map((o, i) => {
          const state = submitted ? (o.correct ? "right" : i === pick ? "wrong" : "idle") : pick === i ? "picked" : "idle";
          return (
            <label
              key={i}
              className={`slip flex min-h-14 cursor-pointer items-center gap-3.5 px-4 py-3 transition-[background-color,translate] duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${
                state === "right" ? "!bg-lit" : state === "wrong" ? "!bg-broken" : state === "picked" ? "translate-x-2 !bg-tape" : submitted ? "" : "hover:!bg-[#eef4fd]"
              }`}
            >
              <input type="radio" name={`${id}-opt`} value={i} aria-label={`${String.fromCharCode(65 + i)}: ${o.text}`} className="sr-only" checked={pick === i} onChange={() => setPick(i)} />
              <span className="w-5 shrink-0 text-center font-hand text-lg font-bold" aria-hidden>{String.fromCharCode(65 + i)}</span>
              <span className="flex-1 whitespace-pre-line text-lg leading-snug [overflow-wrap:anywhere]">{o.text}</span>
              {state === "right" && <Check aria-label="Correct answer" />}
              {state === "wrong" && <X aria-label="Your answer, incorrect" />}
            </label>
          );
        })}
      </fieldset>

      {askConfidence && !submitted && (
        <fieldset>
          <legend className="mb-3 text-lg font-bold">How sure are you?</legend>
          <div className="flex flex-wrap gap-2.5">
            {CONF.map((c) => (
              <label key={c.id} className="cursor-pointer">
                <input type="radio" name={`${id}-conf`} value={c.id} aria-label={`${c.label}: ${c.hint}`} className="peer sr-only" checked={conf === c.id} onChange={() => setConf(c.id)} />
                <span className="slip grid min-h-12 place-items-center px-5 font-semibold peer-checked:!bg-tape peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink">{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {submitted && chosen && (
        <div role="status" className="card p-5">
          <p className="font-display text-2xl font-extrabold tracking-[-0.03em]">{chosen.correct ? (conf === "guess" ? "Right, but you were guessing. Let's make sure." : "Right.") : "Not quite."}</p>
          {!chosen.correct && chosen.misconception && <p className="mt-2">People who pick this usually think: {chosen.misconception}</p>}
          <p className="mt-2 text-ink-2">{question.explanation}</p>
        </div>
      )}

      {submitted ? (
        <button type="button" className="btn btn-primary min-h-14 justify-self-start px-8 text-lg" autoFocus onClick={() => chosen && conf && onDone({ correct: chosen.correct, confidence: conf, chosen })}>
          Continue
        </button>
      ) : (
        <button className="btn btn-primary min-h-14 justify-self-start px-8 text-lg" disabled={pick === null || !conf}>
          {pick === null ? "Pick an answer" : !conf ? "Say how sure you are" : "Check my answer"}
        </button>
      )}
    </form>
  );
}
