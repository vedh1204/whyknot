import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { CodeForm } from "@/components/classroom/CodeForm";

export const metadata: Metadata = { title: "Join a class" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main id="main" className="mx-auto min-h-dvh max-w-[1440px]">
      <header className="px-5 pt-5 md:px-10"><Link href="/" aria-label="Backtrack home" className="inline-flex min-h-11 items-center"><Wordmark /></Link></header>
      <div className="grid gap-8 px-5 py-10 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:items-center lg:gap-16 lg:py-[12vh]">
        <div>
          <h1 className="max-w-[12ch] text-[clamp(2.6rem,5vw,4.75rem)] font-extrabold leading-[0.96] tracking-[-0.045em]">Join your class</h1>
          <p className="mt-5 max-w-[42ch] text-lg leading-relaxed">You won&apos;t be asked for a name or an email. Your teacher sees what the class needs, not who needs it.</p>
        </div>
        <section className="print-card p-6 sm:p-8"><CodeForm initialError={error === "code" ? "No class has that code. Check it with your teacher." : undefined} /></section>
      </div>
    </main>
  );
}
