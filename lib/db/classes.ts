import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { Member } from "@/lib/class";
import type { Mastery } from "@/lib/graph/types";

export type ClassRow = { id: string; user_id: string; map_id: string; title: string; code: string; open: boolean; created_at: string };
export type MemberRow = { id: string; map_id: string | null; target_node: string | null; root_node: string | null; finished_at: string | null };

export const CLASS_COLS = "id, user_id, map_id, title, code, open, created_at";
const MEMBER_COLS = "id, map_id, target_node, root_node, finished_at";

/** `code` must already be tidied by normaliseCode. */
export async function classByCode(code: string): Promise<ClassRow | null> {
  const { data, error } = await createAdminSupabase().from("classes").select(CLASS_COLS).eq("code", code).maybeSingle();
  if (error) throw error;
  return data as ClassRow | null;
}

export async function memberFor(classId: string, userId: string): Promise<MemberRow | null> {
  const { data, error } = await createAdminSupabase().from("class_members").select(MEMBER_COLS).eq("class_id", classId).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data as MemberRow | null;
}

/**
 * Every student's result, without who they are. Only for classSummary on the server: check the class
 * belongs to the signed-in teacher first, and never send these rows to a browser.
 */
export async function classMembers(classId: string): Promise<Member[]> {
  const { data, error } = await createAdminSupabase().from("class_members").select("target_node, root_node, finished_at, maps(mastery(node_id, state))").eq("class_id", classId);
  if (error) throw error;
  type Row = { target_node: string | null; root_node: string | null; finished_at: string | null; maps: { mastery: { node_id: string; state: Mastery }[] } | null };
  return (data as unknown as Row[]).map((r) => ({
    target: r.target_node,
    root: r.root_node,
    finished: Boolean(r.finished_at),
    mastery: Object.fromEntries((r.maps?.mastery ?? []).map((m) => [m.node_id, m.state])),
  }));
}

/** The teacher's map behind a student's class copy, or null for any other map. */
export async function classMapFor(mapId: string): Promise<string | null> {
  const { data, error } = await createAdminSupabase().from("class_members").select("classes(map_id)").eq("map_id", mapId).limit(1).maybeSingle();
  if (error) console.warn("Class lookup failed; writing this student's own questions"); // slower, but it still works
  return (data?.classes as unknown as { map_id: string } | null | undefined)?.map_id ?? null;
}
