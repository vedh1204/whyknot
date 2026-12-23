"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { demoGraph } from "@/lib/demo/calculus";
import { retestDiagnostic, sampleLesson } from "@/lib/demo/try";
import { blockedBy, powerOf, surge, type Power } from "@/lib/graph/power";
import type { Mastery } from "@/lib/graph/types";
import type { MCQ } from "@/lib/rootcause/mcq";
import { reducedMotion } from "@/components/ui/reduced-motion";
import { BoardMap } from "./BoardMap";
import { STATE } from "./labels";
import { LOOKS, type Look, type LookName } from "./looks";
import css from "./board.module.css";

type Phase = "stuck" | "learn" | "fixed" | "retest" | "done";

// The sample student: fine on graphs and rearranging, wrong on fractions, so slope never got going.
const KNOWN: Record<string, Mastery> = { functions: "green", graphs: "green", algebra: "green", slope: "amber" };
const STUCK: Record<string, Mastery> = { ...KNOWN, fractions: "gap" };
const FIXED: Record<string, Mastery> = { ...KNOWN, fractions: "green" };
const DONE: Record<string, Mastery> = { ...FIXED, slope: "green" };
const stateOf = (p: Phase) => (p === "stuck" || p === "learn" ? STUCK : p === "done" ? DONE : FIXED);
const BEFORE = powerOf(demoGraph, KNOWN);
const SPREAD = surge(demoGraph, STUCK, FIXED); // the same path both ways: how the gap spreads, and how the fix does
const paint = (l: Look) => ({ "--wall": l.wall, "--quiet": l.quiet, "--act": l.act, "--act-hover": l.actHover, "--shade": l.shadow, "--lit": l.paper.lit, "--paper": l.paper.open, "--cut": l.paper.cut, "--broken": l.paper.broken }) as CSSProperties;
const name = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;

export function BoardScreen({ wall = "blue" }: { wall?: LookName }) {
  const look = LOOKS[wall];
  const [phase, setPhase] = useState<Phase>("stuck");
  const [check, setCheck] = useState(0);
  const [picked, setPicked] = useState<string | null>("fractions");
  const [list, setList] = useState(false);
  const [no3D, setNo3D] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const mastery = stateOf(phase);
  const power = useMemo(() => powerOf(demoGraph, mastery), [mastery]);
  const lesson = useMemo(() => sampleLesson("fractions"), []);
  const retest = useMemo(() => retestDiagnostic("slope").main, []);
  const later = Object.keys(SPREAD).length - 2; // everything after Slope

  // Each new step starts at its heading, for keyboard and screen reader users. Not on first load.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    const calm = reducedMotion();
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }, [phase, check]);
  const go = (p: Phase, topic: string | null) => {
    moved.current = true;
    setPicked(topic);
    setPhase(p);
  };

  return (
    <main id="main" className={css.root} style={paint(look)}>
      <div className={css.side}>
        <header className={css.top}>
          <span className={css.brand}>backtrack</span>
          <span className={css.sample}>Calculus notes, sample</span>
          {!no3D && <button type="button" className={css.switch} onClick={() => setList((v) => !v)}>{list ? "Show the board" : "Show as a list"}</button>}
        </header>

        <div className={css.say}>
          {phase === "stuck" && (
            <>
              <h1 ref={heading} tabIndex={-1}>You got stuck on slope. The tear is in fractions.</h1>
              <p>You set the slope up correctly, then divided only the top of the fraction. Everything that hangs from fractions came loose with it.</p>
              <button type="button" className={css.act} onClick={() => { setCheck(0); go("learn", "fractions"); }}>Fix fractions</button>
            </>
          )}
          {phase === "learn" && (
            <>
              <h1 ref={heading} tabIndex={-1} className={css.small}>{lesson.keyIdea}</h1>
              <Question
                key={check}
                q={lesson.check[check]}
                count={`Question ${check + 1} of ${lesson.check.length}`}
                next={check + 1 < lesson.check.length ? "Next question" : "Tape it back together"}
                onDone={() => {
                  moved.current = true;
                  if (check + 1 < lesson.check.length) setCheck(check + 1);
                  else go("fixed", null);
                }}
              />
            </>
          )}
          {phase === "fixed" && (
            <>
              <h1 ref={heading} tabIndex={-1}>Fractions is holding again.</h1>
              <p>Nothing is blocking slope now, or the {later} topics after it. A white card is ready to learn. It turns green once you show you understand it.</p>
              <button type="button" className={css.act} onClick={() => go("retest", "slope")}>Try slope again</button>
            </>
          )}
          {phase === "retest" && (
            <>
              <h1 ref={heading} tabIndex={-1} className={css.small}>A new slope question. You haven&apos;t seen this one.</h1>
              <Question q={retest} next="Turn slope green" onDone={() => go("done", "slope")} />
            </>
          )}
          {phase === "done" && (
            <>
              <h1 ref={heading} tabIndex={-1}>Slope is yours. <span className={css.line}>Rate of change is next.</span></h1>
              <p>Slope looked like the problem, but fractions was. That&apos;s why another hour of slope questions wouldn&apos;t have helped.</p>
              <button type="button" className={css.act} onClick={() => go("stuck", "fractions")}>Start again</button>
            </>
          )}
        </div>

        <Reading id={picked} power={power} mastery={mastery} />
      </div>

      <BoardMap graph={demoGraph} power={power} steps={phase === "stuck" || phase === "fixed" ? SPREAD : undefined} before={BEFORE} selected={picked} onSelect={setPicked} look={look} list={list || no3D} onNo3D={() => setNo3D(true)} />
    </main>
  );
}

/** What the chosen card's state means, in words. */
function Reading({ id, power, mastery }: { id: string | null; power: Record<string, Power>; mastery: Record<string, Mastery> }) {
  const n = demoGraph.nodes.find((x) => x.id === id);
  if (!n || !id) return <p className={css.reading} role="status">Pick a card to see what it needs.</p>;
  const gap = power[id] === "cut" ? blockedBy(demoGraph, mastery, id) : null;
  return (
    <p className={css.reading} role="status">
      <strong>{n.name}</strong> <span className={css.state} data-power={power[id]}>{gap ? `Blocked by ${name(gap).toLowerCase()}` : STATE[power[id]]}</span>
      <span className={css.about}>{n.summary}</span>
    </p>
  );
}

function Question({ q, count, next, onDone }: { q: MCQ; count?: string; next: string; onDone: () => void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const picked = choice === null ? null : q.options[choice];
  return (
    <div className={css.question}>
      {count && <p className={css.count}>{count}</p>}
      <h2 id="board-q">{q.prompt}</h2>
      <div className={css.options} role="group" aria-labelledby="board-q">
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
