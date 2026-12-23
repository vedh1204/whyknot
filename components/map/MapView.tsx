"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Maximize2, Minimize2, X } from "lucide-react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { afterFixing, estimateMinutes, recoveryPath, unlocks } from "@/lib/graph/unlock";
import { cardStates } from "@/lib/graph/power";
import { addTopics } from "@/app/app/subjects/actions";
import { Board } from "@/components/board/Board";
import { STATE } from "@/components/board/labels";
import { TopicList } from "@/components/board/TopicList";
import { NodePanel } from "./NodePanel";
import { Legend } from "./Legend";
import { Segmented } from "@/components/ui/Segmented";

function canDraw(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
const noop = () => () => {};
const NARROW = "(max-width: 639px)";
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function MapView({
  mapId,
  subjectId,
  graph,
  mastery,
  isNew,
  missingTopicIds,
  root,
  target,
  pick = null,
}: {
  mapId: string;
  subjectId: string;
  graph: Graph;
  mastery: Record<string, Mastery>;
  isNew: boolean;
  missingTopicIds: string[];
  root?: string | null;
  target?: string | null;
  /** A card to open with. */
  pick?: string | null;
}) {
  const router = useRouter();
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const expand = useRef<HTMLButtonElement>(null);
  const [full, setFull] = useState(false);
  const [height, setHeight] = useState(640);
  const [miss, setMiss] = useState(false);
  const drawn = useSyncExternalStore(noop, canDraw, () => true);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [view, setView] = useState<"board" | "list" | null>(null);
  const mode = drawn ? view ?? "board" : "list";
  const [selected, setSelected] = useState<string | null>(pick && graph.nodes.some((n) => n.id === pick) ? pick : null);
  const [query, setQuery] = useState("");
  const [after, setAfter] = useState(false);
  const [toast, setToast] = useState(isNew && missingTopicIds.length > 0);
  const [adding, start] = useTransition();

  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const rootOk = root && graph.nodes.some((n) => n.id === root) ? root : null;
  const opened = useMemo(() => (rootOk ? unlocks(graph, rootOk, mastery) : []), [graph, rootOk, mastery]);
  const path = useMemo(() => (rootOk && target ? recoveryPath(graph, rootOk, target) : []), [graph, rootOk, target]);
  const minutes = estimateMinutes(path.length ? path : rootOk ? [rootOk] : [], mastery);

  const shownMastery = useMemo(() => (after && rootOk ? afterFixing(mastery, rootOk) : mastery), [after, rootOk, mastery]);
  const states = useMemo(() => cardStates(graph, mastery), [graph, mastery]);
  // The details panel shows the view the map shows, and says when that's the After preview rather than now.
  const panelNote =
    !after || !rootOk || !selected
      ? null
      : selected === rootOk
        ? `This is how it looks with ${name(rootOk)} fixed. Right now it's marked ${STATE[states[rootOk]].toLowerCase()}.`
        : opened.includes(selected)
          ? `This opens up once ${name(rootOk)} is fixed.`
          : null;

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (!full || !canvas.current) return;
    const before = 640;
    const observer = new ResizeObserver(([entry]) => setHeight(Math.max(180, Math.floor(entry.contentRect.height))));
    observer.observe(canvas.current);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Where native fullscreen is unavailable, keep keyboard focus inside the expanded workspace.
    const outside: HTMLElement[] = [];
    for (let el: HTMLElement | null = frame.current; el && el !== document.body; el = el.parentElement) {
      for (const sibling of el.parentElement?.children ?? []) {
        if (sibling !== el && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.setAttribute("inert", "");
          outside.push(sibling);
        }
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener("keydown", escape);
    return () => {
      observer.disconnect();
      setHeight(before);
      document.body.style.overflow = previous;
      outside.forEach((el) => { el.inert = false; });
      document.removeEventListener("keydown", escape);
    };
  }, [full]);

  async function toggleFullscreen() {
    if (full) {
      if (document.fullscreenElement === frame.current) await document.exitFullscreen();
      setFull(false);
      expand.current?.focus({ preventScroll: true });
      return;
    }
    if (document.fullscreenEnabled && frame.current?.requestFullscreen) {
      try {
        await frame.current.requestFullscreen();
        return;
      } catch { /* Embedded browsers can decline fullscreen. Fill the viewport instead. */ }
    }
    setFull(true);
  }

  function select(id: string) {
    setMiss(false);
    setSelected(id);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = graph.nodes.find((n) => n.name.toLowerCase() === q) ?? graph.nodes.find((n) => n.name.toLowerCase().includes(q));
    if (hit) select(hit.id);
    else setMiss(true);
  }

  const seg = {
    className: "slip p-1",
    itemClass: "inline-flex min-h-11 items-center gap-1.5 px-4 font-bold",
    activeClass: "bg-tape text-ink",
    idleClass: "text-ink-2",
    indicatorClass: "bg-tape",
  };

  return (
    <div className="grid gap-5">
      {toast && (
        <div className="sticky-note flex flex-wrap items-center gap-3 px-5 py-3" role="status">
          <p className="flex-1 font-semibold">Your map has {graph.nodes.length} topics. Add the {missingTopicIds.length} new ones to your checklist?</p>
          <button
            className="btn btn-soft btn-sm" disabled={adding}
            onClick={() =>
              start(async () => {
                await addTopics(subjectId, missingTopicIds.map(name), missingTopicIds);
                setToast(false);
                router.refresh();
              })
            }
          >
            {adding ? "Adding…" : "Add to checklist"}
          </button>
          <button className="grid size-11 place-items-center rounded hover:bg-ink/10" onClick={() => setToast(false)} aria-label="Dismiss"><X size={18} aria-hidden /></button>
        </div>
      )}

      {rootOk && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="min-w-60 flex-1">
            <p className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em]">
              {after ? `With ${name(rootOk)} fixed, ${opened.length} more ${opened.length === 1 ? "topic opens" : "topics open"} up.` : `Fixing ${name(rootOk)} frees ${opened.length} ${opened.length === 1 ? "topic" : "topics"}.`}
            </p>
            {minutes > 0 && <p className="mt-1 text-muted">Roughly {minutes} minutes of work{target ? `, following the red string to ${name(target)}` : ""}.</p>}
          </div>
          <Segmented
            label="Before or after fixing it"
            options={[{ value: "now", label: "Now" }, { value: "after", label: "Once fixed" }]}
            value={after ? "after" : "now"}
            onChange={(v) => setAfter(v === "after")}
            {...seg}
          />
        </div>
      )}

      <div ref={frame} className={full ? "map-full" : "grid min-w-0 gap-3"}>
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={search} className="flex min-w-0 flex-1 basis-56 gap-2 sm:max-w-md" role="search">
            <label htmlFor="map-search" className="sr-only">Find a topic</label>
            <input id="map-search" list="map-concepts" className="field min-w-0 flex-1" placeholder="Find a topic" value={query} onChange={(e) => { setQuery(e.target.value); setMiss(false); }} />
            <datalist id="map-concepts">{graph.nodes.map((n) => <option key={n.id} value={n.name} />)}</datalist>
            <button className="btn btn-soft shrink-0">Find</button>
          </form>
          <div className="flex items-center gap-2 sm:ml-auto">
            {drawn && (
              <Segmented
                label="Map view"
                options={[
                  { value: "board", label: <><LayoutGrid size={16} aria-hidden /> Board</> },
                  { value: "list", label: <><List size={16} aria-hidden /> List</> },
                ]}
                value={mode}
                onChange={setView}
                {...seg}
              />
            )}
            <button ref={expand} className="slip grid size-[52px] place-items-center" onClick={toggleFullscreen}
              aria-label={full ? "Exit fullscreen" : "Open fullscreen"} title={full ? "Exit fullscreen" : "Open fullscreen"}>
              {full ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
            </button>
          </div>
          {miss && <p role="status" className="w-full font-semibold">No topic by that name. Try a shorter one, or browse the list.</p>}
        </div>

        {/* The topic's sheet sits beside the board from 1280 px; below that it slides up from the bottom, so the board keeps the full width. */}
        <div className={full ? `map-full-body ${selected ? "xl:grid-cols-[minmax(0,1fr)_350px]" : ""}` : `grid gap-6 ${selected ? "xl:grid-cols-[minmax(0,1fr)_350px]" : ""}`}>
          <div ref={canvas} className={full ? "min-h-0 min-w-0 overflow-auto" : "min-w-0"}>
            {mode === "board" ? (
              <div className={narrow ? "-mx-5" : "md:-mx-6"}>
                <Board graph={graph} mastery={shownMastery} selected={selected} path={path} onSelect={select} height={height} />
              </div>
            ) : (
              <div className="card max-w-3xl p-5 sm:p-7">
                <TopicList graph={graph} mastery={shownMastery} selected={selected} path={path} onSelect={select} />
              </div>
            )}
          </div>
          {selected && (
            <NodePanel mapId={mapId} graph={graph} nodeId={selected} mastery={shownMastery} note={panelNote} onSelect={select} onClose={() => setSelected(null)} />
          )}
        </div>
        {!full && <Legend />}
      </div>
    </div>
  );
}
