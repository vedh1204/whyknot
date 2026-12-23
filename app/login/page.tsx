import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { TornCard } from "@/components/ui/TornCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; mode?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  return (
    <main id="main" className="grid min-h-dvh content-start gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-center lg:gap-16 lg:px-[clamp(20px,5vw,80px)]">
      <div className="flex flex-col lg:h-full lg:py-3">
        <Link href="/" aria-label="Backtrack home" className="inline-flex min-h-11 items-center self-start"><Wordmark /></Link>
        <div className="my-auto max-lg:hidden">
          <p className="max-w-[13ch] font-display text-[clamp(2.6rem,4.6vw,4.5rem)] font-extrabold leading-[0.97] tracking-[-0.045em]">Bring the notes that lost you.</p>
          <p className="mt-10 text-[2.1rem]"><TornCard name="Fractions" /><span className="ml-10 inline-block align-top"><TornCard name="Slope" mended /></span></p>
          <p className="mt-10 max-w-[40ch] text-lg leading-relaxed">Backtrack turns them into a map, shows you which card tore, and keeps track of the ones you&apos;ve taped back up.</p>
        </div>
      </div>
      <section className="print-card mt-3 p-6 sm:p-9">
        <LoginForm next={next} initialError={sp.error} initialMode={sp.mode === "signup" ? "signup" : "signin"} />
      </section>
    </main>
  );
}
