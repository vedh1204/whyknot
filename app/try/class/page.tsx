import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { ClassView } from "@/components/classroom/ClassView";
import { classSummary } from "@/lib/class";
import { demoGraph } from "@/lib/demo/calculus";
import { sampleClass } from "@/lib/demo/class";

export const metadata: Metadata = { title: "A sample class", description: "What a teacher sees: which missing foundation a class shares, without names. Made-up data." };

export default function SampleClassPage() {
  return (
    <main id="main" className="mx-auto min-h-dvh max-w-[1440px]">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 md:px-10">
        <Link href="/" aria-label="Backtrack home" className="inline-flex min-h-11 items-center"><Wordmark /></Link>
        <Link href="/app/class" className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline">Start your own class</Link>
      </header>
      <ClassView
        title="Calculus, a class of 28"
        graph={demoGraph}
        summary={classSummary(demoGraph, sampleClass)}
        note={<p className="slip mb-5 inline-block -rotate-1 px-3.5 py-2 font-semibold">This class is made up, to show what a teacher sees. Nobody here is real.</p>}
      />
    </main>
  );
}
