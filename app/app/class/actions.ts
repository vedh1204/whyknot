"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { pilotCode } from "@/lib/pilot";

export async function createClass(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const user = await requireUser("/app/class");
  const mapId = String(form.get("mapId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  if (!title) return { error: "Give the class a name first." };
  // Students get a copy of this subject's extracted notes: the teacher must confirm they may share them.
  if (form.get("shareOk") !== "on") return { error: "Tick the box to confirm you can share these notes." };
  const supabase = await createServerSupabase();
  const { data: own } = await supabase.from("maps").select("id").eq("id", mapId).eq("user_id", user.id).maybeSingle();
  if (!own) return { error: "Choose one of your own maps." };
  let id: string | null = null;
  for (let i = 0; i < 4 && !id; i++) {
    const { data, error } = await supabase.from("classes").insert({ user_id: user.id, map_id: mapId, title, code: pilotCode() }).select("id").single();
    if (data) id = data.id;
    else if (error.code !== "23505") break; // anything but a code that's already taken
  }
  if (!id) return { error: "Couldn't make the class. Try again." };
  redirect(`/app/class/${id}`);
}

/** Closing stops new students joining. Those already in can finish, and their results still count. */
export async function setClassOpen(classId: string, open: boolean): Promise<{ error?: string }> {
  await requireUser("/app/class");
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("classes").update({ open }).eq("id", classId).select("id").maybeSingle();
  if (!data) return { error: "Couldn't save that. Try again." };
  revalidatePath(`/app/class/${classId}`);
  return {};
}
