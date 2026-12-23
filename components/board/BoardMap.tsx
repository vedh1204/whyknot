"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { reducedMotion, watchMotion } from "@/components/ui/reduced-motion";
import { depths } from "@/lib/graph/dag";
import type { Power } from "@/lib/graph/power";
import type { Graph } from "@/lib/graph/types";
import type { BoardScene } from "./BoardScene";
import { STATE } from "./labels";
import type { Look } from "./looks";
import css from "./board.module.css";

type Props = {
  graph: Graph;
  power: Record<string, Power>;
  /** In what order a change reaches each topic. */
  steps?: Record<string, number>;
  /** How the board looks for a moment when it first opens, before the gap tears. */
  before: Record<string, Power>;
  selected: string | null;
  onSelect: (id: string) => void;
  look: Look;
  list: boolean;
  /** 3D isn't available here, so the list is the only view. */
  onNo3D: () => void;
};

/** The pinboard, with the same information as a list for anyone who can't use 3D or would rather not. */
export function BoardMap({ graph, power, steps, before, selected, onSelect, look, list, onNo3D }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<BoardScene | null>(null);
  const live = useRef({ power, steps, before, selected, onSelect, onNo3D });
  const opened = useRef(false);
  const [ready, setReady] = useState(false);
  const reduce = useSyncExternalStore(watchMotion, reducedMotion, () => true);

  useEffect(() => {
    live.current = { power, steps, before, selected, onSelect, onNo3D };
  });

  useEffect(() => {
    const el = host.current;
    if (!el || list) return;
    let made: BoardScene | null = null;
    let gone = false;
    let rip = 0;
    const clear = document.documentElement.dataset.font === "dyslexia";
    const font = clear ? '"Atkinson Hyperlegible"' : '"Shantell Sans Variable"';
    // The names are drawn onto the cards, so the font has to be here first.
    Promise.all([import("./BoardScene"), document.fonts.load(`650 18px ${font}`).catch(() => [])])
      .then(([{ BoardScene }]) => {
        if (gone) return;
        made = new BoardScene(el, graph, { reduce, font: `${font}, sans-serif`, look, onSelect: (id) => live.current.onSelect(id), onLost: () => live.current.onNo3D() });
        const first = !opened.current && !reduce;
        opened.current = true;
        made.setPower(first ? live.current.before : live.current.power);
        made.select(first ? null : live.current.selected);
        if (first)
          rip = window.setTimeout(() => {
            made?.setPower(live.current.power, live.current.steps);
            made?.select(live.current.selected);
          }, 1100);
        scene.current = made;
        setReady(true);
      })
      .catch((e) => {
        console.warn("3D board failed; showing the list instead", e);
        if (!gone) live.current.onNo3D();
      });
    return () => {
      gone = true;
      clearTimeout(rip);
      scene.current = null;
      made?.dispose();
      setReady(false);
    };
  }, [graph, look, reduce, list]);

  useEffect(() => scene.current?.setPower(power, steps, 200), [power, steps]);
  useEffect(() => scene.current?.select(selected), [selected]);

  return (
    <section className={css.map} aria-label="Concept map">
      {list ? (
        <TopicList graph={graph} power={power} selected={selected} onSelect={onSelect} />
      ) : (
        <div ref={host} className={css.stage}>{!ready && <p className={css.wait} role="status">Pinning up your topics</p>}</div>
      )}
    </section>
  );
}

function TopicList({ graph, power, selected, onSelect }: Pick<Props, "graph" | "power" | "selected" | "onSelect">) {
  const depth = depths(graph);
  const nodes = [...graph.nodes].sort((a, b) => depth[a.id] - depth[b.id]);
  return (
    <div className={css.list}>
      <p>Foundations come first.</p>
      <ol>
        {nodes.map((n) => (
          <li key={n.id}>
            <button type="button" aria-pressed={n.id === selected} onClick={() => onSelect(n.id)}>
              <span>{n.name}</span>
              <small data-power={power[n.id]}>{STATE[power[n.id]]}</small>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
