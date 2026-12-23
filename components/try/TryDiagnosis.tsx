"use client";

import { useState } from "react";
import Link from "next/link";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";
import { LessonView } from "@/components/learn/LessonView";
import { demoGraph } from "@/lib/demo/calculus";
import { retestDiagnostic, sampleDiagnostic, sampleLesson } from "@/lib/demo/try";
import type { CheckSummary } from "@/lib/checks";
import { journey, type JourneyInput } from "@/lib/journey";
import { JourneyCard } from "./JourneyCard";
import type { Mastery } from "@/lib/graph/types";
import { recoveryPath, unlocks } from "@/lib/graph/unlock";
import { SideBoard } from "@/components/learn/SideBoard";
import { MasteredMoment } from "@/components/learn/MasteredMoment";

const name = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;
/** A sample concept's name as it reads mid-sentence: "fractions", "the derivative", "the chain rule". */
const phrase = (id: string) => {
  const n = name(id);
  const lower = n[0].toLowerCase() + n.slice(1);
  return /\brule$/i.test(n) ? `the ${lower}` : lower;
};

async function loadSample(_mapId: string, nodeId: string) {
  return sampleDiagnostic(nodeId);
}

async function loadRetest(_mapId: string, nodeId: string) {
  return retestDiagnostic(nodeId);
}

async function loadLesson(_mapId: string, nodeId: string) {
  return sampleLesson(nodeId);
}

type Found = JourneyInput["found"];
/** `round` counts lesson-and-retest cycles on the same topic: the demo has one set of retest questions per concept. */
type Stage =
  | { kind: "diagnose" }
  | { kind: "lesson"; target: string; found: Found; round: number; repeat: boolean }
  | { kind: "retest"; target: string; found: Found; lesson: CheckSummary; round: number };

const STEPS = ["Find the cause", "Learn it", "Try again"] as const;

function Steps({ at }: { at: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-6 gap-y-2" aria-label="Demo steps">
      {STEPS.map((s, i) => (
        <li key={s} className={i === at ? "slip -rotate-1 px-3.5 py-1.5 font-semibold" : i < at ? "text-muted line-through decoration-2" : "text-muted"} aria-current={i === at ? "step" : undefined}>
          {i < at && <span className="sr-only">Done: </span>}{s}
        </li>
      ))}
    </ol>
  );
}

const startFree = (
  <div className="card flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-6">
    <div className="min-w-52 flex-1">
      <p className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em]">Do this with your own notes</p>
      <p className="mt-1 text-muted">Upload a PDF and Backtrack builds your map, then teaches the missing piece from your own pages. No sign-up needed.</p>
    </div>
    <Link href="/login" className="btn btn-primary">Start free</Link>
  </div>
);

/**
 * The public demo: one full learning cycle on a sample map. Fixed questions, no AI calls, nothing saved.
 * `intro` (the page's welcome) sits above the topic picker; `bar` is the slim header that stays throughout.
 * `topic` starts straight on one concept (the landing page's slope example links here with it).
 */
export function TryDiagnosis({ intro, bar, footnote, topic }: { intro?: React.ReactNode; bar?: React.ReactNode; footnote?: React.ReactNode; topic?: string | null }) {
  const [stage, setStage] = useState<Stage>({ kind: "diagnose" });
  const [first, setFirst] = useState(topic && demoGraph.nodes.some((n) => n.id === topic) ? topic : null);
  const [started, setStarted] = useState(Boolean(first));
  const [before, setBefore] = useState<Record<string, Mastery>>({});
  const top = () => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce" ? "instant" : "smooth" });

  let body: React.ReactNode;
  if (stage.kind === "lesson") {
    const { target, found, round, repeat } = stage;
    body = (
      <SideBoard graph={demoGraph} mastery={before} nodeId={found.focus} path={found.focus !== target ? recoveryPath(demoGraph, found.focus, target) : undefined}>
      <div className="grid gap-7">
        <Steps at={1} />
        <p className="max-w-2xl text-lg">
          {repeat
            ? `The ${name(found.focus)} lesson again, with the same two checks: the demo has one lesson per concept. With your own notes, Backtrack writes a fresh one.`
            : `A short lesson on ${name(found.focus)}, then two quick checks. With your own notes, the lesson is written from your pages and cites them.`}
        </p>
        <LessonView
          key={`lesson-${round}`}
          mapId="sample"
          nodeId={found.focus}
          nodeName={name(found.focus)}
          load={loadLesson}
          persist={false}
          onComplete={(checks) => {
            setStage({ kind: "retest", target, found, lesson: checks, round });
            top();
          }}
        />
      </div>
      </SideBoard>
    );
  } else if (stage.kind === "retest") {
    const { target, found, lesson, round } = stage;
    // Checks that didn't hold: ask about that concept again before the target, so a right answer there can't hide
    // it. When the lesson was on the target itself, it takes two right answers on it instead of one.
    const recheck = !lesson.passed && found.focus !== target;
    const twice = !lesson.passed && found.focus === target;
    body = (
      <div className="grid gap-7">
        <Steps at={2} />
        <p className="max-w-2xl text-lg">
          {recheck
            ? `Your ${name(found.focus)} checks were ${lesson.right} of ${lesson.total}, so first a question on ${phrase(found.focus)}, then ${phrase(target)} again.`
            : twice
              ? `Your ${name(found.focus)} checks were ${lesson.right} of ${lesson.total}, so this time it takes two right answers on ${phrase(target)}.`
              : `Now the same diagnosis on ${phrase(target)} again.`}
          {round > 1 ? " The demo has one set of these questions per concept, so you've seen them before; with your own notes they're new every time." : " All new questions: you haven't seen any of them yet."}
        </p>
        <RootCauseRunner
          key={`retest-${round}`}
          mapId="sample"
          subjectId=""
          graph={demoGraph}
          mastery={lesson.passed && found.focus !== target ? { ...before, [found.focus]: "green" } : before}
          recentGreen={[]}
          initialTarget={target}
          loadQuestions={loadRetest}
          persist={false}
          allowRestart={false}
          checkFirst={recheck ? [found.focus] : undefined}
          confirm={twice ? [target] : undefined}
          summary={({ state, attempts, mastery }) => {
            const j = journey({ target, found, lesson, retest: { attempts, results: state.results, root: state.root }, round }, name, phrase);
            const next = j.next;
            return (
              <JourneyCard
                j={j}
                success={j.verdict === "fixed" && found.kind === "gap" ? (
                  <MasteredMoment nodeName={name(found.focus)} opens={unlocks(demoGraph, found.focus, mastery).map(name)} target={found.focus !== target ? name(target) : null} retested />
                ) : null}
                nextLabel={next ? `${next === found.focus ? "Learn" : "Now learn"} ${name(next)}${next === found.focus ? " again" : ""}` : null}
                onNext={() => {
                  if (!next) return;
                  setBefore(mastery);
                  // A different concept next (a gap the retest found further down, or the target itself): the latest
                  // answers put the trouble there.
                  setStage({ kind: "lesson", target, found: next === found.focus ? found : { kind: "gap", focus: next, why: [] }, round: round + 1, repeat: next === found.focus });
                  top();
                }}
              />
            );
          }}
          demoActions={
            <div className="grid gap-3">
              {startFree}
              <button className="btn btn-ghost justify-self-start" onClick={() => { setFirst(null); setStage({ kind: "diagnose" }); setStarted(false); top(); }}>Start over with another topic</button>
            </div>
          }
        />
      </div>
    );
  } else
    body = (
      <div className="grid gap-7">
        {started && <Steps at={0} />}
        <RootCauseRunner
          key={`diagnose-${first ?? "pick"}`}
          mapId="sample"
          subjectId=""
          graph={demoGraph}
          mastery={{}}
          recentGreen={[]}
          initialTarget={first}
          loadQuestions={loadSample}
          persist={false}
          continueLabel={(f) => (f ? `Learn ${f} now` : "Continue")}
          lead={intro}
          onStart={() => setStarted(true)}
          onComplete={(r, evidence) => {
            if (!r.focus || r.kind === "clear") return;
            setBefore(evidence);
            setStage({ kind: "lesson", target: r.target, found: { kind: r.kind, focus: r.focus, why: r.why }, round: 1, repeat: false });
            top();
          }}
          demoActions={startFree}
        />
      </div>
    );

  return (
    <>
      {bar}
      <div className="px-5 md:px-10 pb-10 pt-6">
        {body}
        {footnote}
      </div>
    </>
  );
}
