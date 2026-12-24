import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ClassControls } from "@/components/classroom/ClassControls";
import { ClassView } from "@/components/classroom/ClassView";
import { requireUser } from "@/lib/auth";
import { classSummary } from "@/lib/class";
import { CLASS_COLS, classMembers, type ClassRow } from "@/lib/db/classes";
import { loadMap } from "@/lib/db/maps";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Class" };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/app/class/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createServerSupabase();
  // Row-level security: only the teacher who made the class gets past this line.
  const { data } = await supabase.from("classes").select(CLASS_COLS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const room = data as ClassRow;
  const [loaded, members] = await Promise.all([loadMap(room.map_id), classMembers(room.id)]);
  if (!loaded) notFound();
  const graph = { nodes: loaded.map.nodes, links: loaded.map.links };
  return <ClassView title={room.title} graph={graph} summary={classSummary(graph, members)} mapId={room.map_id} side={<ClassControls classId={room.id} code={room.code} open={room.open} />} />;
}
