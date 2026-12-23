import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadMap } from "@/lib/db/maps";
import { cardStates } from "@/lib/graph/power";
import { STATE } from "@/components/board/labels";
import { recoveryPath, unlocks } from "@/lib/graph/unlock";
import { SideBoard } from "./SideBoard";
import { LearnHeader, type JourneyStep } from "./LearnHeader";

/** Server wrapper shared by the learning pages: checks access, loads the concept, renders the header. */
export async function LearnPage({
  mapId,
  nodeId,
  feature,
  title,
  target,
  children,
}: {
  mapId: string;
  nodeId: string | undefined;
  feature: Exclude<JourneyStep, "rootcause" | "retest">;
  title: string;
  /** The concept the student was originally stuck on, when it differs from this one. */
  target?: string | null;
  children: (ctx: { nodeName: string; nodeId: string; subjectId: string; targetName: string | null; opens: string[]; concepts: { id: string; name: string }[] }) => React.ReactNode;
}) {
  await requireUser(`/app/map/${mapId}/${feature}${nodeId ? `?node=${encodeURIComponent(nodeId)}` : ""}`);
  const loaded = await loadMap(mapId);
  if (!loaded) notFound();
  const node = loaded.map.nodes.find((n) => n.id === nodeId);
  if (!node) notFound();
  const graph = { nodes: loaded.map.nodes, links: loaded.map.links };
  const state = cardStates(graph, loaded.mastery)[node.id];
  const nameOf = (id: string) => loaded.map.nodes.find((n) => n.id === id)?.name ?? null;
  const targetName = target && target !== node.id ? nameOf(target) : null;
  const opens = unlocks(graph, node.id, loaded.mastery).map((id) => nameOf(id) ?? id);
  return (
    <>
      <LearnHeader
        mapId={mapId}
        mapTitle={loaded.map.title}
        kicker={title}
        title={node.name}
        status={<span className="state" data-state={state}>{STATE[state]}</span>}
        step={feature}
        targetName={targetName}
      />
      <div className="px-5 md:px-10 pt-8 pb-12">
        <SideBoard graph={graph} mastery={loaded.mastery} nodeId={node.id} path={targetName && target ? recoveryPath(graph, node.id, target) : undefined}>
        {children({ nodeName: node.name, nodeId: node.id, subjectId: loaded.map.subject_id, targetName, opens, concepts: loaded.map.nodes.map((n) => ({ id: n.id, name: n.name })) })}
        </SideBoard>
      </div>
    </>
  );
}
