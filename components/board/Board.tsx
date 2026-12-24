"use client";

import { useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type Ref } from "react";
import { reducedMotion, watchMotion } from "@/components/ui/reduced-motion";
import { cardStates, spread } from "@/lib/graph/power";
import type { Graph, Mastery } from "@/lib/graph/types";
import type { BoardScene } from "./BoardScene";
import { STATE, type StateWords } from "./labels";
import { TopicList } from "./TopicList";

export type BoardHandle = { knock(id: string): void };

type Props = {
  graph: Graph;
  mastery: Record<string, Mastery>;
  /** What the board shows for a moment when it first opens, so the change that follows is seen happening. */
  intro?: Record<string, Mastery>;
  selected?: string | null;
  /** Topics to join with red string, such as the way back from a gap. */
  path?: string[] | null;
  onSelect?: (id: string) => void;
  handleRef?: Ref<BoardHandle>;
  /** The height to fill. A map with too many topics for it makes the board taller. Left out, it fills its container on wide screens. */
  height?: number;
  label?: string;
  /** What each colour is called. A module constant: a new object would rebuild the board. */
  words?: StateWords;
};

const NONE: string[] = [];

/** The concept map as cards on a wall, in 3D. Where 3D can't run, the same topics as a list. */
export function Board({ graph, mastery, intro, selected = null, path, onSelect, handleRef, height, label = "Concept map", words = STATE }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<BoardScene | null>(null);
  const live = useRef({ mastery, intro, selected, path, onSelect, height });
  const shown = useRef<Record<string, Mastery> | null>(null);
  const [ready, setReady] = useState(false);
  const [no3D, setNo3D] = useState(false);
  const reduce = useSyncExternalStore(watchMotion, reducedMotion, () => true);

  useEffect(() => {
    live.current = { mastery, intro, selected, path, onSelect, height };
  });
  useImperativeHandle(handleRef, () => ({ knock: (id) => scene.current?.knock(id) }), []);

  useEffect(() => {
    const el = host.current;
    if (!el || no3D) return;
    let made: BoardScene | null = null;
    let gone = false;
    let wait = 0;
    const clear = document.documentElement.dataset.font === "dyslexia";
    const font = clear ? '"Atkinson Hyperlegible"' : '"Shantell Sans Variable"';
    // The names are drawn onto the cards, so the font has to be here first.
    Promise.all([import("./BoardScene"), document.fonts.load(`650 18px ${font}`).catch(() => [])])
      .then(([{ BoardScene }]) => {
        if (gone) return;
        made = new BoardScene(el, graph, { words, reduce, font: `${font}, "Noto Sans Devanagari Variable", sans-serif`, room: live.current.height ?? null, onSelect: (id) => live.current.onSelect?.(id), onLost: () => setNo3D(true) });
        const now = live.current;
        const first = shown.current === null && !reduce ? now.intro : undefined;
        shown.current = first ?? now.mastery;
        made.setPower(cardStates(graph, shown.current));
        if (first)
          wait = window.setTimeout(() => {
            const { mastery: to, selected: id, path: way } = live.current;
            made?.setPower(cardStates(graph, to), spread(graph, first, to));
            made?.select(id);
            made?.trace(way ?? NONE);
            shown.current = to;
          }, 1100);
        else {
          made.select(now.selected);
          made.trace(now.path ?? NONE, true);
        }
        scene.current = made;
        setReady(true);
      })
      .catch((e) => {
        console.warn("3D board failed; showing the list instead", e);
        if (!gone) setNo3D(true);
      });
    return () => {
      gone = true;
      clearTimeout(wait);
      scene.current = null;
      made?.dispose();
      setReady(false);
    };
  }, [graph, reduce, no3D, words]);

  useEffect(() => {
    if (!scene.current || !shown.current || shown.current === mastery) return;
    scene.current.setPower(cardStates(graph, mastery), spread(graph, shown.current, mastery), 200);
    shown.current = mastery;
  }, [graph, mastery]);
  useEffect(() => scene.current?.select(selected), [selected]);
  useEffect(() => scene.current?.trace(path ?? NONE), [path]);
  useEffect(() => scene.current?.setRoom(height ?? null), [height]);

  if (no3D)
    return (
      <section className="card m-5 p-5" aria-label={label}>
        <TopicList graph={graph} mastery={mastery} selected={selected} path={path} onSelect={onSelect} words={words} />
      </section>
    );
  return (
    <section aria-label={label} className={`relative ${height ? "" : "lg:h-full"}`} style={{ minHeight: height }}>
      <div ref={host} className={`board ${height ? "" : "h-[760px] lg:h-full"}`} style={{ height }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-muted" role="status">Pinning up your topics</p>}
    </section>
  );
}
