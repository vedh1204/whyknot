"use client";

import { useFormStatus } from "react-dom";
import { BackupChoice } from "@/components/ui/BackupChoice";

const ERRORS: Record<string, string> = {
  signin: "Couldn't start a guest session. Wait a minute, then try again.",
  full: "This class is full. Tell your teacher.",
};

function Start() {
  const { pending } = useFormStatus();
  return <button className="btn btn-primary min-h-14 justify-self-start px-8 text-lg" disabled={pending}>{pending ? "Getting your map ready" : "Start"}</button>;
}

/** What a student reads and agrees to before joining. */
export function JoinCard({ title, action, error }: { title: string; action: () => Promise<void>; error?: string }) {
  return (
    <form action={action} className="print-card grid max-w-2xl gap-5 p-6 sm:p-8">
      <h1 className="text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold">{title}</h1>
      <p className="text-lg leading-relaxed">Pick the topic you&apos;re stuck on and answer a few questions. Backtrack finds what&apos;s underneath it, then teaches you that. It takes about 5 minutes.</p>
      <ul className="grid list-disc gap-1.5 pl-5">
        <li>No name, no email. Your teacher only sees totals for the class, and only once three of you have finished.</li>
        <li>It isn&apos;t a test. If you don&apos;t know, say you&apos;re guessing.</li>
        <li>Google&apos;s Gemini AI writes the questions from your class notes, and it reads anything you type. Leave out personal details.</li>
      </ul>
      <BackupChoice />
      {error && <p role="alert" className="alert">{ERRORS[error] ?? "Something went wrong. Try again."}</p>}
      <Start />
    </form>
  );
}
