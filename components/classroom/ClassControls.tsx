"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import { setClassOpen } from "@/app/app/class/actions";

const EVERY = 15_000;

/** The code to put on the whiteboard, and the switch that lets students in. New results arrive by themselves. */
export function ClassControls({ classId, code, open }: { classId: string; code: string; open: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), EVERY);
    return () => clearInterval(t);
  }, [router]);

  return (
    <div className="sticky-note grid gap-3 p-5">
      <p>{open ? <>Students go to <strong>/join</strong> on this site and type</> : "Closed. No one new can join with"}</p>
      <p className="font-display text-5xl font-extrabold tracking-[.06em]" aria-label={`Class code ${code.split("").join(" ")}`}>{code}</p>
      <div className="flex flex-wrap gap-2">
        {open && (
          <button
            className="btn btn-soft btn-sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`${window.location.origin}/class/${code}`);
                setMsg("Link copied.");
              } catch {
                setMsg(`Couldn't copy. The link is ${window.location.origin}/class/${code}`);
              }
            }}
          >
            <Copy size={16} aria-hidden /> Copy the link
          </button>
        )}
        <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => setMsg((await setClassOpen(classId, !open)).error ?? null))}>
          {open ? "Stop new students joining" : "Let students join again"}
        </button>
      </div>
      {msg && <p role="status" className="font-semibold [overflow-wrap:anywhere]">{msg}</p>}
    </div>
  );
}
