"use client";

import { postAI, type AIPhase, type Report } from "@/lib/ai/progress";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarPlus, Search } from "lucide-react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { diagRound, finishRound } from "@/lib/rootcause/round";
import { nextStep, outcome, recordAnswer, startRun, type NodeResult, type Outcome, type RCState } from "@/lib/rootcause/engine";
import type { Attempt } from "@/lib/journey";
import type { MCQ } from "@/lib/rootcause/mcq";
import { estimateMinutes, recoveryPath, unlocks } from "@/lib/graph/unlock";
import { depths } from "@/lib/graph/dag";
import { nextStepAfter } from "@/lib/flow";
import { saveNodeResult, saveSession } from "@/app/app/map/[id]/learn-actions";
import { createTodos } from "@/app/app/planner/actions";
import { Board, type BoardHandle } from "@/components/board/Board";
import { STATE } from "@/components/board/labels";
import { TornCard } from "@/components/ui/TornCard";
import { cardStates, type CardState } from "@/lib/graph/power";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";
import { QuestionCard, type QuestionResult } from "./QuestionCard";
import { NextStepBar } from "./NextStepBar";

type Diag = { main: MCQ; followUp: MCQ; repeatTags: string[] };
const RESULT_TO_STATE: Record<NodeResult, CardState> = { understood: "lit", shaky: "shaky", gap: "broken" };
const RESULT_TO_MASTERY: Record<NodeResult, Mastery> = { understood: "green", shaky: "amber", gap: "gap" };

export type Diagnostic = Diag;

const browserStore = () => (typeof window === "undefined" ? null : window.localStorage);

async function fetchDiagnostic(mapId: string, nodeId: string, report?: Report): Promise<Diag> {
  // A new round after each finished diagnosis, so a retest gets fresh questions instead of the cached ones.
  const round = diagRound(browserStore(), mapId, nodeId);
  const res = await postAI("/api/ai/diagnostic", { mapId, nodeId, round }, report);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Couldn't get a question.");
  return body;
}

function subscribeWide(cb: () => void) {
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function RootCauseRunner({
  mapId,
  subjectId,
  graph,
  mastery,
  recentGreen,
  initialTarget,
  loadQuestions = fetchDiagnostic,
  persist = true,
  onComplete,
  demoActions,
  continueLabel,
  allowRestart = true,
  onStart,
  onFinish,
  lead,
  checkFirst,
  confirm,
  summary,
}: {
  mapId: string;
  subjectId: string;
  graph: Graph;
  mastery: Record<string, Mastery>;
  recentGreen: string[];
  initialTarget: string | null;
  /** Override for previews; defaults to the AI route. */
  loadQuestions?: (mapId: string, nodeId: string, report?: Report) => Promise<Diag>;
  /** Save results to the account (off in previews). */
  persist?: boolean;
  /** Pilot mode: replaces the next-step links with one Continue button. */
  /**
   * `focus`: what to learn next: the confirmed gap, else a likely weak spot (a slip, or a right answer you weren't sure of), else null.
   * `kind`: which of those it is. `why`: what the wrong answers on the focus suggested.
   */
  onComplete?: (r: { target: string; root: string | null; rootName: string | null; focus: string | null; confident: string[]; kind: Outcome["kind"]; why: string[] }, mastery: Record<string, Mastery>) => void;
  /** Label for the button that calls onComplete. */
  continueLabel?: (focusName: string | null) => string;
  /** Show "Diagnose something else" at the end (off when the page offers its own way to start over). */
  allowRestart?: boolean;
  /** Public demo: no links into an account; these actions replace the next step. */
  demoActions?: React.ReactNode;
  /** Words above the topic picker. */
  lead?: React.ReactNode;
  /** Called when the student picks the concept to diagnose. */
  onStart?: (target: string) => void;
  /** Called as soon as a diagnosis ends, while its result is still on screen. */
  onFinish?: (r: { target: string; root: string | null }) => void;
  /** Concepts to check before the target: a retest after a lesson whose checks went badly. */
  checkFirst?: string[];
  /** Concepts that need two right, sure answers: the target, after a lesson on it whose checks failed. */
  confirm?: string[];
  /** Replaces the result card at the end (the demo's journey). Gets the finished run and every answer, in order. */
  summary?: (r: { state: RCState; attempts: Attempt[]; mastery: Record<string, Mastery> }) => React.ReactNode;
}) {
  // The board only shows on wide screens: don't start WebGL on phones, where it's hidden.
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia("(min-width: 1024px)").matches, () => false);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  // Suggest the most advanced concepts first: that's usually where students feel stuck.
  const levels = useMemo(() => depths(graph), [graph]);
  const [target, setTarget] = useState<string | null>(initialTarget && graph.nodes.some((n) => n.id === initialTarget) ? initialTarget : null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<RCState | null>(() => (target ? startRun(graph, target, { knownGreen: new Set(recentGreen), checkFirst, confirm }) : null));
  // When a diagnosis finishes, move its concepts to a new round of questions for next time (the demo has fixed questions).
  const finished = state?.done ? state.order.join("|") : null;
  useEffect(() => {
    if (finished && !demoActions) finishRound(browserStore(), mapId, finished.split("|"));
  }, [finished, mapId, demoActions]);
  const [diag, setDiag] = useState<Record<string, Diag>>({});
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const [notes, setNotes] = useState<Record<string, { tag: string; text: string }[]>>({});
  const [planned, setPlanned] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Answers are not revealed during the diagnosis (so a follow-up isn't answered with a hint); they're shown at the end.
  const [log, setLog] = useState<{ nodeId: string; q: MCQ; r: QuestionResult }[]>([]);
  const handle = useRef<BoardHandle>(null);
  const loaded = useRef(new Set<string>());

  const step = state && !state.done ? nextStep(state) : null;
  const live = useMemo(() => {
    const m = { ...mastery };
    for (const [id, r] of Object.entries(state?.results ?? {})) m[id] = RESULT_TO_MASTERY[r];
    return m;
  }, [mastery, state]);

  // Load the questions for the concept being asked (once per concept).
  const askId = step?.nodeId ?? null;
  useEffect(() => {
    if (!askId || loaded.current.has(askId)) return;
    let cancelled = false;
    (async () => {
      try {
        const body = await loadQuestions(mapId, askId, (p) => { if (!cancelled) setProgress(p); });
        if (cancelled) return;
        loaded.current.add(askId);
        setDiag((d) => ({ ...d, [askId]: body }));
      } catch (e) {
        if (!cancelled) setError({ id: askId, message: e instanceof Error ? e.message : "Couldn't get a question." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [askId, mapId, retry, loadQuestions]);

  function begin(id: string) {
    setTarget(id);
    setState(startRun(graph, id, { knownGreen: new Set(recentGreen), checkFirst, confirm }));
    onStart?.(id);
  }

  function answer(r: QuestionResult) {
    if (!state || !step) return;
    const d = diag[step.nodeId];
    setLog((l) => [...l, { nodeId: step.nodeId, q: step.followUp ? d.followUp : d.main, r }]);
    const tag = r.chosen.misconceptionTag;
    const seen = r.correct ? [] : [{ tag, text: r.chosen.misconception }];
    const nodeNotes = [...(notes[step.nodeId] ?? []), ...seen];
    setNotes((n) => ({ ...n, [step.nodeId]: nodeNotes }));
    const next = recordAnswer(state, graph, step.nodeId, { grade: r.correct ? "correct" : "wrong", confidence: r.confidence, repeatMisconception: Boolean(tag && d?.repeatTags.includes(tag)) });
    const result = next.results[step.nodeId];
    if (result && !state.results[step.nodeId]) {
      handle.current?.knock(step.nodeId);
      if (persist) saveNodeResult({ mapId, nodeId: step.nodeId, result, misconceptions: nodeNotes.filter((x) => x.tag) }).catch(() => setSaveFailed(true));
    }
    if (next.done && target) onFinish?.({ target, root: next.root });
    if (next.done && target && persist) {
      saveSession({ mapId, text: next.root ? `Diagnosis on ${name(target)} found ${name(next.root)}` : `Diagnosis on ${name(target)}: no gap found` }).catch(() => setSaveFailed(true));
    }
    setProgress(undefined);
    setState(next);
  }

  // ---- pick a concept ----
  if (!state || !target) {
    const matches = query.trim() ? graph.nodes.filter((n) => n.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : [...graph.nodes].sort((a, b) => (levels[b.id] ?? 0) - (levels[a.id] ?? 0)).slice(0, 8);
    const states = cardStates(graph, mastery);
    return (
      <div className="grid gap-x-6 gap-y-6 lg:grid-cols-[minmax(0,.62fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-4">
          {lead}
          <label htmlFor="stuck" className={lead ? "sr-only" : "text-xl font-bold"}>What are you stuck on?</label>
          <input id="stuck" className="field text-lg" placeholder="Try: chain rule" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul className="flex flex-wrap gap-2.5">
            {matches.map((n) => (
              <li key={n.id}><button className="slip min-h-12 px-4 font-hand text-lg font-semibold hover:!bg-[#eef4fd]" onClick={() => begin(n.id)}>{n.name}{mastery[n.id] && mastery[n.id] !== "untested" && <span className="sr-only">, {STATE[states[n.id]]}</span>}</button></li>
            ))}
          </ul>
          {matches.length === 0 && <p role="status" className="font-semibold">No topic by that name. Try one word from it.</p>}
          {!lead && <p className="max-w-[48ch] text-muted">You get a few quick questions, working down from that topic to what it hangs from, until one of them tears.</p>}
        </div>
        {wide && <div className="-mt-6 min-w-0"><Board graph={graph} mastery={mastery} onSelect={begin} height={600} label="Pick the topic you're stuck on" /></div>}
      </div>
    );
  }

  const out = state.done ? outcome(state, graph) : null;
  const focus = !out ? null : out.kind === "gap" || out.kind === "slip" ? out.nodeId : out.kind === "unsure" ? out.nodeIds[0] : null;
  const trace = askId && !state.order.includes(askId) ? [...state.order, askId] : state.order;
  const tracking = askId ?? state.root;
  const path = tracking ? recoveryPath(graph, tracking, target) : [];
  const opened = state.root ? unlocks(graph, state.root, live) : [];
  const liveStates = cardStates(graph, live);
  const minutes = estimateMinutes(path.length ? path : state.root ? [state.root] : [], live);

  return (
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 content-start gap-7">
        <ol className="flex flex-wrap gap-2.5" aria-label="Topics checked so far">
          {trace.map((id) => {
            const active = id === askId;
            const shown = state.results[id] ? RESULT_TO_STATE[state.results[id]] : "open";
            return (
              <li key={id} aria-current={active ? "step" : undefined} className={`state trace-item px-3 py-1.5 font-hand ${active ? "outline-2 outline-offset-2 outline-ink" : ""}`} data-state={shown}>
                {name(id)}<span className="sr-only">: {active ? "checking now" : STATE[shown]}</span>
              </li>
            );
          })}
        </ol>

        {saveFailed && <p role="status" className="text-muted">Couldn&apos;t save your progress just now. Your results on this page are still correct.</p>}
        {!state.done && step && (
          <>
            {error?.id === step.nodeId && (
              <div role="alert" className="alert flex flex-wrap items-center gap-3">
                <span className="flex-1">{error.message}</span>
                <button className="btn btn-soft btn-sm" onClick={() => { setProgress(undefined); setError(null); setRetry((r) => r + 1); }}>Try again</button>
              </div>
            )}
            {error?.id === step.nodeId && !demoActions && <StudyBackup mapId={mapId} nodeId={step.nodeId} mode="diagnostic" />}
            {!diag[step.nodeId] ? (
              error?.id !== step.nodeId && (
                <AIWait phase={progress} label={`Getting a question on ${name(step.nodeId)}`} />
              )
            ) : (
              <QuestionCard
                key={`${step.nodeId}-${step.followUp}`}
                label={step.followUp ? `${name(step.nodeId)}, once more from a different angle` : `Question ${state.tested + 1}, on ${name(step.nodeId)}`}
                question={step.followUp ? diag[step.nodeId].followUp : diag[step.nodeId].main}
                revealAnswer={false}
                onDone={answer}
              />
            )}
          </>
        )}

        {state.done && (
          <div className="grid gap-7">
            {summary ? (
              summary({ state, mastery: live, attempts: log.map(({ nodeId, r }) => ({ nodeId, correct: r.correct, confidence: r.confidence })) })
            ) : state.root ? (
              <section aria-labelledby="root-h">
                <h2 id="root-h" className="text-[clamp(1.5rem,2.4vw,2rem)] font-extrabold">
                  {state.root === target ? "The tear is right here:" : `It isn't ${name(target)}. It's what's under it:`}
                  <span className="mt-6 block text-[clamp(2.4rem,4.4vw,3.6rem)] tracking-normal"><TornCard name={name(state.root)} /></span>
                </h2>
                <p className="mt-8 max-w-[54ch] text-lg">
                  {opened.length > 0
                    ? `Fix this and ${opened.length} more ${opened.length === 1 ? "topic opens" : "topics open"} up${minutes ? `. Roughly ${minutes} minutes of work` : ""}.`
                    : state.root === target ? "Everything under it held up, so this is the one to work on." : "Everything under it held up, so start here."}
                </p>
                {(notes[state.root] ?? []).some((n) => n.text) && (
                  <div className="mt-5 max-w-[54ch] text-lg">
                    <p className="font-bold">What your answers suggest</p>
                    <ul className="mt-1 list-disc pl-5">{[...new Map((notes[state.root] ?? []).filter((n) => n.text).map((n) => [n.tag, n.text])).values()].map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                )}
              </section>
            ) : out?.kind === "slip" ? (
              <section aria-labelledby="root-h" className="max-w-[56ch] text-lg">
                <h2 id="root-h" className="text-[clamp(1.9rem,3.4vw,2.75rem)] font-extrabold">Probably a slip on {name(out.nodeId)}</h2>
                <p className="mt-4">You got one question on it wrong and the next one right, and everything underneath held up. That looks like a slip, not a missing foundation. A short lesson is the quickest way to be sure.</p>
              </section>
            ) : out?.kind === "unsure" ? (
              <section aria-labelledby="root-h" className="max-w-[56ch] text-lg">
                <h2 id="root-h" className="text-[clamp(1.9rem,3.4vw,2.75rem)] font-extrabold">No gap found, but you weren&apos;t sure</h2>
                <p className="mt-4">Every answer was right, but you weren&apos;t sure about {out.nodeIds.map(name).join(", ")}. Explaining it in your own words is a quick way to find out.</p>
              </section>
            ) : (
              <section aria-labelledby="root-h" className="max-w-[56ch] text-lg">
                <h2 id="root-h" className="text-[clamp(1.9rem,3.4vw,2.75rem)] font-extrabold">Nothing torn here</h2>
                <p className="mt-4">You answered {name(target)} correctly, and you were sure. If it still feels hard, try explaining it in your own words.</p>
              </section>
            )}

            {state.confidentMisconceptions.length > 0 && (
              <div className="sticky-note p-5">
                <p className="font-bold">You were sure, but wrong, about {state.confidentMisconceptions.map(name).join(", ")}</p>
                <p className="mt-1">These matter most. They feel right, so nobody goes back to check them.</p>
              </div>
            )}

            {log.length > 0 && (
              <details className="card px-5 py-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold">Your answers ({log.filter((x) => x.r.correct).length} of {log.length} right)</summary>
                <ol className="mb-3 mt-2 grid divide-y divide-line">
                  {log.map(({ nodeId, q, r }, i) => (
                    <li key={i} className="grid gap-1 py-4">
                      <p className="text-muted">{name(nodeId)}</p>
                      <p className="whitespace-pre-line font-semibold">{q.prompt}</p>
                      <p className={r.correct ? "font-semibold text-good" : "font-semibold text-bad"}>
                        {r.correct ? "Right" : "Wrong"}{r.confidence === "sure" ? ", and you were sure" : r.confidence === "guess" ? ", and you were guessing" : ", and you weren't sure"}: {r.chosen.text}
                      </p>
                      {!r.correct && <p>The answer is <strong>{q.options.find((o) => o.correct)?.text}</strong>. {r.chosen.misconception && <span className="text-muted">People who pick yours usually think: {r.chosen.misconception}</span>}</p>}
                      <p className="text-ink-2">{q.explanation}</p>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {onComplete && (focus || !demoActions) ? (
              <button
                className="btn btn-primary min-h-14 justify-self-start px-8 text-lg"
                onClick={() =>
                  onComplete({
                    target,
                    focus,
                    root: state.root,
                    rootName: state.root ? name(state.root) : null,
                    confident: state.confidentMisconceptions.map(name),
                    kind: out?.kind ?? "clear",
                    why: focus ? [...new Set((notes[focus] ?? []).map((n) => n.text).filter(Boolean))] : [],
                  }, live)
                }
              >
                {continueLabel ? continueLabel(focus ? name(focus) : null) : "Continue"}
              </button>
            ) : (
            <>
            {path.length > 1 && (
              <section aria-labelledby="path-h">
                <h3 id="path-h" className="text-2xl font-extrabold">Your way back</h3>
                <ol className="mt-4 flex flex-wrap items-center gap-y-3">
                  {path.map((id, i) => {
                    const card = <>{i + 1}. {name(id)}</>;
                    const look = "state inline-flex min-h-11 items-center px-3.5 font-hand";
                    return (
                      <li key={id} className="flex items-center">
                        {i > 0 && <span className="h-1 w-7 bg-pin" aria-hidden />}
                        {demoActions ? <span className={look} data-state={liveStates[id]}>{card}</span>
                          : <Link href={`/app/map/${mapId}/lesson?node=${encodeURIComponent(id)}&target=${encodeURIComponent(target)}`} className={look} data-state={liveStates[id]}>{card}</Link>}
                      </li>
                    );
                  })}
                </ol>
                {!demoActions && <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/app/map/${mapId}?root=${encodeURIComponent(state.root!)}&target=${encodeURIComponent(target)}`} className="btn btn-ghost btn-sm">See before and after on the map</Link>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={planned}
                    onClick={async () => {
                      const today = new Date();
                      await createTodos(path.filter((id) => live[id] !== "green").map((id, i) => {
                        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
                        return { title: `Study ${name(id)}`, dueDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, subjectId };
                      }));
                      setPlanned(true);
                    }}
                  >
                    <CalendarPlus size={16} aria-hidden /> {planned ? "Added to your planner" : "Add to my planner"}
                  </button>
                </div>}
              </section>
            )}

            {demoActions ? demoActions : state.root ? (
              <NextStepBar mapId={mapId} step={nextStepAfter({ kind: "rootcause", root: state.root })} nodeName={name(state.root)} target={target} note="A short lesson written from your own notes." />
            ) : out?.kind === "slip" ? (
              <NextStepBar mapId={mapId} step={{ feature: "lesson", nodeId: out.nodeId }} nodeName={name(out.nodeId)} target={target} note="A short lesson written from your own notes, with three quick checks." />
            ) : (
              <NextStepBar mapId={mapId} step={{ feature: "teachback", nodeId: out?.kind === "unsure" ? out.nodeIds[0] : target }} nodeName={name(out?.kind === "unsure" ? out.nodeIds[0] : target)} />
            )}
            {allowRestart && <button className="btn btn-ghost justify-self-start" onClick={() => { loaded.current.clear(); setDiag({}); setNotes({}); setLog([]); setState(null); setTarget(null); }}>
              <Search size={16} aria-hidden /> Diagnose something else
            </button>}
            </>
            )}
          </div>
        )}
      </div>

      {wide && (
        <div className="-mt-4 min-w-0">
          <div className="sticky top-4">
            <Board handleRef={handle} graph={graph} mastery={live} selected={tracking} path={path.length ? path : trace} height={620} label="Your map, updating as you answer" />
          </div>
        </div>
      )}
    </div>
  );
}
