import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { TryDiagnosis } from "@/components/try/TryDiagnosis";

export const metadata: Metadata = { title: "Try a live diagnosis", description: "Find the root cause behind a calculus topic you're stuck on. No account, no upload." };

const header = (
  <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 md:px-10">
    <Link href="/" aria-label="Backtrack home" className="inline-flex min-h-11 items-center"><Wordmark /></Link>
    <Link href="/login" className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline">Use my own notes</Link>
  </header>
);

/** `?topic=slope` starts straight on that concept: the landing page's worked example links here. */
export default async function TryPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { topic } = await searchParams;
  return (
    <main id="main" className="mx-auto min-h-dvh max-w-[1440px]">
      <TryDiagnosis
        topic={typeof topic === "string" ? topic : null}
        intro={
          <div className="mb-3">
            <h1 className="text-[clamp(2.4rem,4.4vw,4rem)] font-extrabold leading-[0.97] tracking-[-0.045em]">Which one feels hardest?</h1>
            <p className="mt-4 max-w-[46ch] text-lg leading-relaxed">
              These are sample calculus notes. Pick a card, answer a few questions and say how sure you are. Backtrack finds the tear, teaches it, then checks again. It takes about 5 minutes.
            </p>
          </div>
        }
        bar={header}
        footnote={<p className="mt-10 max-w-2xl text-sm text-muted">These sample questions are written in advance, so this demo is instant and nothing is saved. With your own notes, Backtrack writes questions for your material.</p>}
      />
    </main>
  );
}
