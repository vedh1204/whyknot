"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { reducedMotion, watchMotion } from "@/components/ui/reduced-motion";
import { depths } from "@/lib/graph/dag";
import type { Power } from "@/lib/graph/power";
import type { Graph } from "@/lib/graph/types";
import { POWER_LABEL } from "./labels";
import type { PowerScene } from "./PowerScene";
import css from "./power.module.css";

type Props = {
  graph: Graph;
  power: Record<string, Power>;
  /** Set when power has just come back: the order in which the current reaches each topic. */
  steps?: Record<string, number>;
  selected: string | null;
  onSelect: (id: string) => void;
};

/** The circuit map, with the same information as a list for anyone who can't use 3D or would rather not. */
export function PowerMap({ graph, power, steps, selected, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<PowerScene | null>(null);
  const live = useRef({ power, selected, onSelect });
  const [broken, setBroken] = useState(false);
  const [list, setList] = useState(false);
  const [ready, setReady] = useState(false);
  const reduce = useSyncExternalStore(watchMotion, reducedMotion, () => true);
  const showList = list || broken;

  useEffect(() => {
    live.current = { power, selected, onSelect };
  });

  useEffect(() => {
    const el = host.current;
    if (!el || showList) return;
    let made: PowerScene | null = null;
    let gone = false;
    import("./PowerScene")
      .then(({ PowerScene }) => {
        if (gone) return;
        made = new PowerScene(el, graph, { reduce, onSelect: (id) => live.current.onSelect(id), onLost: () => setBroken(true) });
        made.setPower(live.current.power);
        made.select(live.current.selected);
        scene.current = made;
        setReady(true);
      })
      .catch((e) => {
        console.warn("3D map failed; showing the list instead", e);
        if (!gone) setBroken(true);
      });
    return () => {
      gone = true;
      scene.current = null;
      made?.dispose();
    };
  }, [graph, reduce, showList]);

  useEffect(() => scene.current?.setPower(power, steps), [power, steps]);
  useEffect(() => scene.current?.select(selected), [selected]);

  return (
    <section className={css.map} aria-label="Concept map">
      {showList ? (
        <TopicList graph={graph} power={power} selected={selected} onSelect={onSelect} />
      ) : (
        <div ref={host} className={css.stage}>{!ready && <p className={css.wait} role="status">Wiring up the map</p>}</div>
      )}
      <div className={css.tools}>
        {!showList && (
          <>
            <button type="button" aria-label="Zoom in" onClick={() => scene.current?.zoom(1.45)}>+</button>
            <button type="button" aria-label="Zoom out" onClick={() => scene.current?.zoom(1 / 1.45)}>−</button>
            <button type="button" onClick={() => scene.current?.reset()}>Whole map</button>
          </>
        )}
        {!broken && <button type="button" onClick={() => { setReady(false); setList((v) => !v); }}>{list ? "Show the 3D map" : "Show as a list"}</button>}
      </div>
    </section>
  );
}

function TopicList({ graph, power, selected, onSelect }: Omit<Props, "steps">) {
  const depth = depths(graph);
  const nodes = [...graph.nodes].sort((a, b) => depth[a.id] - depth[b.id]);
  return (
    <div className={css.list}>
      <p>Foundations come first.</p>
      <ol>
        {nodes.map((n) => (
          <li key={n.id}>
            <button type="button" data-power={power[n.id]} aria-pressed={n.id === selected} onClick={() => onSelect(n.id)}>
              <i aria-hidden />
              <span>{n.name}</span>
              <small>{POWER_LABEL[power[n.id]]}</small>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
