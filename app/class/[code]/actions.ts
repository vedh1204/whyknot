"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { MAX_MEMBERS, normaliseCode } from "@/lib/class";
import { classByCode, memberFor } from "@/lib/db/classes";
import { copyMapForUser } from "@/lib/db/pilot";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

/** Signs the student in as a guest (no name or email), adds them to the class and gives them their own copy of the map. */
export async function joinClass(typed: string): Promise<void> {
  const code = normaliseCode(typed);
  const room = code && (await classByCode(code));
  if (!room) redirect("/join?error=code");
  const here = `/class/${room.code}`;
  let user = await getSessionUser();
  if (!user) {
    const { error } = await (await createServerSupabase()).auth.signInAnonymously();
    if (!error) user = await getSessionUser();
    if (!user) redirect(`${here}?error=signin`);
  }

  const admin = createAdminSupabase();
  let member = await memberFor(room.id, user.id);
  if (!member) {
    if (!room.open) redirect(here);
    const { count } = await admin.from("class_members").select("id", { count: "exact", head: true }).eq("class_id", room.id);
    if ((count ?? 0) >= MAX_MEMBERS) redirect(`${here}?error=full`);
    const { error } = await admin.from("class_members").insert({ class_id: room.id, user_id: user.id });
    if (error && error.code !== "23505") throw error; // 23505: a second tap on Start got here first
    member = await memberFor(room.id, user.id);
  }
  // Also reached when an earlier copy failed, so a student is never stuck without a map.
  if (member && !member.map_id) {
    const map_id = await copyMapForUser(room.map_id, user.id, room.title, "Class");
    const { error } = await admin.from("class_members").update({ map_id }).eq("id", member.id);
    if (error) throw error;
  }
  redirect(here);
}

const Result = z.object({ target: z.string().min(1).max(60), root: z.string().min(1).max(60).nullable() });

/** The first diagnosis is the one the class counts. Fixing the gap later shows up through the student's own map. */
export async function sendResult(typed: string, result: { target: string; root: string | null }): Promise<{ ok: boolean }> {
  const code = normaliseCode(typed);
  const parsed = Result.safeParse(result);
  const user = await getSessionUser();
  const room = code && (await classByCode(code));
  const member = room && user ? await memberFor(room.id, user.id) : null;
  if (!member || !parsed.success) return { ok: false };
  const { error } = await createAdminSupabase()
    .from("class_members")
    .update({ target_node: parsed.data.target, root_node: parsed.data.root, finished_at: new Date().toISOString() })
    .eq("id", member.id)
    .is("finished_at", null);
  return { ok: !error };
}
