"use client";

import Link from "next/link";
import { useState } from "react";
import { Wordmark } from "@/components/brand/Logo";
import { Board } from "@/components/board/Board";
import { STATE } from "@/components/board/labels";
import { demoGraph } from "@/lib/demo/calculus";
import { blockedBy, cardStates } from "@/lib/graph/power";
import type { Mastery } from "@/lib/graph/types";
import { recoveryPath } from "@/lib/graph/unlock";

// The sample student: fine on graphs and rearranging, wrong on fractions, so everything that needs fractions is stuck.
const BEFORE: Record<string, Mastery> = { functions: "green", graphs: "green", algebra: "green" };
const STUCK: Record<string, Mastery> = { ...BEFORE, fractions: "gap" };
const STATES = cardStates(demoGraph, STUCK);
const nameOf = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;

/** The first screen: what WhyKnot does, beside a real map doing it. */
export function Hero() {
  const [picked, setPicked] = useState("fractions");
  const node = demoGraph.nodes.find((n) => n.id === picked)!;
  const gap = STATES[picked] === "cut" ? blockedBy(demoGraph, STUCK, picked) : null;
  const [path, setPath] = useState<string[]>([]);

  function pick(id: string) {
    setPicked(id);
    const under = STATES[id] === "cut" ? blockedBy(demoGraph, STUCK, id) : null;
    setPath(under ? recoveryPath(demoGraph, under, id) : []);
  }

  return (
    <section className="grid lg:min-h-[max(680px,100svh)] lg:grid-cols-[minmax(0,.74fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col px-5 pt-5 lg:pb-8 lg:pl-[clamp(20px,4vw,64px)] lg:pr-2">
        <header className="flex flex-wrap items-center justify-between gap-x-5">
          <Wordmark />
          <nav aria-label="Main" className="flex items-center gap-5 font-semibold">
            <a href="#how" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline max-sm:hidden">How it works</a>
            <Link href="/join" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Join a class</Link>
            <Link href="/login" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Sign in</Link>
          </nav>
        </header>
        <div className="flex flex-1 flex-col items-start justify-center py-8 lg:py-10">
          <h1 className="text-[clamp(2.6rem,5vw,4.75rem)] font-extrabold leading-[0.96] tracking-[-0.045em]"><span className="block">Ask why.</span> Find the knot.</h1>
          <p className="mt-5 max-w-[42ch] text-lg leading-relaxed text-pretty">
            Stuck on slope? The knot is often further up the string, in fractions. WhyKnot pins your notes up as a map, follows the string to the card that tore, and teaches you that one first.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/try" className="btn btn-primary min-h-14 px-7 text-lg">Try a live diagnosis</Link>
            <Link href="/login" className="btn btn-soft min-h-14 px-6 text-lg">Use my own notes</Link>
          </div>
        </div>
        <p className="min-h-[5.4em] max-w-[46ch] leading-normal max-lg:order-last" role="status">
          <span className="mr-2 text-lg font-bold">{node.name}</span>
          <span className="state" data-state={STATES[picked]}>{gap ? `Blocked by ${nameOf(gap).toLowerCase()}` : STATE[STATES[picked]]}</span>
          <span className="mt-1 block text-muted">{node.summary}</span>
        </p>
      </div>
      <div className="min-w-0">
        <Board graph={demoGraph} mastery={STUCK} intro={BEFORE} selected={picked} path={path} onSelect={pick} label="Example map from calculus notes. Pick a card to see what it needs." />
      </div>
    </section>
  );
}
