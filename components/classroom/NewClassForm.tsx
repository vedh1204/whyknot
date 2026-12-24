"use client";

import { useActionState } from "react";
import { createClass } from "@/app/app/class/actions";

export function NewClassForm({ maps }: { maps: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(createClass, {});
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 font-semibold">
        Class name
        <input name="title" className="field font-normal" placeholder="Year 10 maths, set 2" maxLength={80} required />
      </label>
      <label className="grid gap-1.5 font-semibold">
        Map to check them on
        <select name="mapId" className="field font-normal" required>
          {maps.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="shareOk" required className="mt-1 size-5 shrink-0 accent-[var(--ink)]" />
        <span>I&apos;m allowed to share these notes with the class. Each student gets their own copy of the map and the text of the notes, never the PDF.</span>
      </label>
      {state.error && <p role="alert" className="alert">{state.error}</p>}
      <button className="btn btn-primary justify-self-start" disabled={pending}>{pending ? "Making the class" : "Make the class"}</button>
    </form>
  );
}
