"use client";

import { useActionState } from "react";
import { findCode } from "@/app/join/actions";

export function CodeForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(findCode, { error: initialError });
  return (
    <form action={action} className="grid gap-4">
      <label htmlFor="code" className="text-xl font-bold">Type the code from your teacher</label>
      <input
        id="code"
        name="code"
        className="field font-display text-3xl font-extrabold uppercase tracking-[.08em]"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        required
        aria-describedby={state.error ? "code-error" : undefined}
        aria-invalid={Boolean(state.error) || undefined}
      />
      {state.error && <p id="code-error" role="alert" className="alert">{state.error}</p>}
      <button className="btn btn-primary min-h-14 justify-self-start px-8 text-lg" disabled={pending}>{pending ? "Looking for it" : "Join"}</button>
    </form>
  );
}
