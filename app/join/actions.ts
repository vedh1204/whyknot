"use server";

import { redirect } from "next/navigation";
import { normaliseCode } from "@/lib/class";
import { classByCode } from "@/lib/db/classes";
import { pilotByCode } from "@/lib/db/pilot";

/** One box for every code: a class, or a study. */
export async function findCode(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const code = normaliseCode(String(form.get("code") ?? ""));
  if (!code) return { error: "A code is 6 letters and numbers. Check it with your teacher." };
  let to: string | null = null;
  try {
    const [room, pilot] = await Promise.all([classByCode(code), pilotByCode(code)]);
    if (room) to = `/class/${code}`;
    else if (pilot) to = `/pilot/${code}`;
  } catch {
    return { error: "Couldn't look that up just now. Try again in a moment." };
  }
  if (!to) return { error: "No class has that code. Check it with your teacher." };
  redirect(to);
}
