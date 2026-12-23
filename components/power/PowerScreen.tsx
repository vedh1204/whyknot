"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { demoGraph } from "@/lib/demo/calculus";
import { retestDiagnostic, sampleLesson } from "@/lib/demo/try";
import { blockedBy, powerOf, surge, type Power } from "@/lib/graph/power";
import type { Mastery } from "@/lib/graph/types";
import type { MCQ } from "@/lib/rootcause/mcq";
import { reducedMotion } from "@/components/ui/reduced-motion";
import { POWER_LABEL } from "./labels";
import { PowerMap } from "./PowerMap";
import css from "./power.module.css";

type Phase = "stuck" | "learn" | "fixed" | "retest" | "done";

// The sample student: fine on graphs and rearranging, wrong on fractions, so slope never got going.
const STUCK: Record<string, Mastery> = { functions: "green", graphs: "green", algebra: "green", fractions: "gap", slope: "amber" };
const FIXED: Record<string, Mastery> = { ...STUCK, fractions: "green" };
const DONE: Record<string, Mastery> = { ...FIXED, slope: "green" };
const stateOf = (p: Phase) => (p === "stuck" || p === "learn" ? STUCK : p === "done" ? DONE : FIXED);
const SURGE = surge(demoGraph, STUCK, FIXED);
const name = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;

export function PowerScreen() {
  const [phase, setPhase] = useState<Phase>("stuck");
  const [check, setCheck] = useState(0);
  const [picked, setPicked] = useState<string | null>("slope");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const mastery = stateOf(phase);
  const power = useMemo(() => powerOf(demoGraph, mastery), [mastery]);
  const lesson = useMemo(() => sampleLesson("fractions"), []);
  const retest = useMemo(() => retestDiagnostic("slope").main, []);
  const opened = Object.keys(SURGE).length - 2; // everything after Slope

  // Each new step starts at its heading, for keyboard and screen reader users. Not on first load.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    // When something changes on the map, show the map; otherwise bring the new step into view.
    const calm = reducedMotion();
    if (phase === "fixed" || phase === "done") window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    else heading.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, [phase, check]);
  const go = (p: Phase) => {
    moved.current = true;
    setPhase(p);
  };

  return (
    <main id="main" className={css.root}>
      <header className={css.top}>
        <span className={css.brand}>Backtrack</span>
        <span>Calculus, sample map</span>
      </header>

      <PowerMap graph={demoGraph} power={power} steps={phase === "fixed" ? SURGE : undefined} selected={picked} onSelect={setPicked} />
      <Reading id={picked} power={power} mastery={mastery} />

      <div className={css.say} data-phase={phase}>
        {phase === "stuck" && (
          <>
            <h1 ref={heading} tabIndex={-1}>Slope went dark because Fractions is broken.</h1>
            <div>
              <p>You set slope up correctly. The current stops at simplifying: you divided only the top of the fraction.</p>
              <button type="button" className={css.act} onClick={() => { setPicked("fractions"); setCheck(0); go("learn"); }}>Fix Fractions</button>
            </div>
          </>
        )}
        {phase === "learn" && (
          <>
            <div>
              <h1 ref={heading} tabIndex={-1} className={css.small}>{lesson.keyIdea}</h1>
              <p className={css.quiet}>Question {check + 1} of {lesson.check.length}</p>
            </div>
            <Question
              key={check}
              q={lesson.check[check]}
              next={check + 1 < lesson.check.length ? "Next question" : "Turn the power back on"}
              onDone={() => {
                if (check + 1 < lesson.check.length) {
                  moved.current = true;
                  setCheck(check + 1);
                } else {
                  setPicked(null);
                  go("fixed");
                }
              }}
            />
          </>
        )}
        {phase === "fixed" && (
          <>
            <h1 ref={heading} tabIndex={-1}>The power is back.</h1>
            <div>
              <p>Nothing is blocking Slope now, or the {opened} topics after it. They glow because you&apos;re ready to learn them. Each one lights up fully once you show you understand it.</p>
              <button type="button" className={css.act} onClick={() => { setPicked("slope"); go("retest"); }}>Try Slope again</button>
            </div>
          </>
        )}
        {phase === "retest" && (
          <>
            <h1 ref={heading} tabIndex={-1} className={css.small}>A new slope question. You haven&apos;t seen this one.</h1>
            <Question q={retest} next="Light up Slope" onDone={() => go("done")} />
          </>
        )}
        {phase === "done" && (
          <>
            <h1 ref={heading} tabIndex={-1}>Slope is lit.</h1>
            <div>
              <p>The slope question wasn&apos;t the real problem. Fractions was. Rate of change is ready when you are.</p>
              <button type="button" className={css.act} onClick={() => { setPicked("slope"); go("stuck"); }}>Start again</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

/** What the chosen topic's bulb means, in words. */
function Reading({ id, power, mastery }: { id: string | null; power: Record<string, Power>; mastery: Record<string, Mastery> }) {
  const n = demoGraph.nodes.find((x) => x.id === id);
  if (!n || !id) return <p className={css.reading} role="status">Tap a topic to see what it needs.</p>;
  const gap = power[id] === "cut" ? blockedBy(demoGraph, mastery, id) : null;
  return (
    <p className={css.reading} role="status" data-power={power[id]}>
      <strong>{n.name}</strong> <span className={css.state}>{gap ? `Blocked by ${name(gap)}` : POWER_LABEL[power[id]]}</span> {n.summary}
    </p>
  );
}

function Question({ q, next, onDone }: { q: MCQ; next: string; onDone: () => void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const picked = choice === null ? null : q.options[choice];
  return (
    <div className={css.question}>
      <h2 id="power-q">{q.prompt}</h2>
      <div className={css.options} role="group" aria-labelledby="power-q">
        {q.options.map((o, i) => (
          <button key={o.text} type="button" aria-pressed={choice === i} data-mark={choice === i ? (o.correct ? "right" : "wrong") : undefined} disabled={picked?.correct && choice !== i} onClick={() => setChoice(i)}>
            {o.text}
          </button>
        ))}
      </div>
      <div role="status" className={css.feedback}>
        {picked?.correct && <p>Right. {q.explanation}</p>}
        {picked && !picked.correct && <p>Not quite. The usual mix-up behind this answer: {picked.misconception} Try another one.</p>}
      </div>
      {picked?.correct && <button type="button" className={css.act} onClick={onDone}>{next}</button>}
    </div>
  );
}
