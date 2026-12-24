import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { TornCard } from "@/components/ui/TornCard";
import { TornEdge } from "@/components/ui/TornEdge";

export const metadata: Metadata = {
  title: "Backtrack: find the gap behind the gap",
  description: "Drop in your notes. Backtrack builds a 3D map of how the ideas connect, then finds the missing foundation behind the topic you're stuck on.",
};

const FAQ = [
  { q: "Is it free?", a: "Yes. Backtrack runs on free tiers (Google's Gemini AI, Supabase and Vercel). There is a daily limit on AI requests so it stays free for everyone." },
  { q: "What happens to my notes?", a: "Your PDF is stored in a private folder only your account can read. The text is sent to Google's Gemini AI to build the map and the questions. Don't upload anything with personal details." },
  { q: "Can the AI be wrong?", a: "Yes. Lessons cite the page of your notes they come from so you can check. The diagnosis questions are multiple choice, marked against a fixed answer key the moment you pick." },
  { q: "Do I need an account?", a: "No. Start as a guest; add an email later in Settings if you want to keep your work across devices." },
  { q: "How would I know it helps?", a: "Run a study. Students take a short quiz, use Backtrack, then take a matched quiz with different questions. Both are marked against an answer key, never by the AI, and every result is shown, including the ones where it didn't help." },
  { q: "Does it work in Hindi?", a: "Menus and speech input switch to Hindi in Settings. The AI answers in the language of your notes." },
];

const PAPERS = [
  { who: "Student A", work: ["slope = run ÷ rise", "= 8/6 = 4/3"], root: "Slope", why: "Simplifies fine, but has the formula upside down.", fix: "Needs a short lesson on rise over run." },
  { who: "Student B", work: ["slope = rise ÷ run", "= 6/8 = 3/8"], root: "Fractions", why: "Sets the slope up correctly, then halves only the top.", fix: "Needs fractions first. After that, slope makes sense." },
];

export default function Home() {
  return (
    <main id="main" className="overflow-x-clip">
      <Hero />

      <section className="band relative mt-12 bg-card px-5 py-16 text-ink md:px-10 lg:mt-7 lg:py-24" aria-labelledby="why-h">
        <TornEdge />
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-16">
          <div>
            <h2 id="why-h" className="text-[clamp(2.1rem,4vw,3.5rem)] font-extrabold">Both wrong. For different reasons.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">Find the slope of the line through (1, 2) and (9, 8). The answer is 3/4. Marked the usual way, both students get the same zero. They need completely different help.</p>
            <Link href="/try?topic=slope" className="btn btn-primary mt-7 min-h-14 px-7 text-lg">Try this exact problem</Link>
            <p className="mt-3 text-muted">No account needed. See which student you are.</p>
          </div>
          <div className="grid gap-10 sm:grid-cols-2 sm:gap-6">
            {PAPERS.map((s, i) => (
              <article key={s.who} className={i ? "sm:mt-10" : ""}>
                <div className={`ruled taped relative border border-line pb-8 pr-4 pt-8 shadow-[0_10px_18px_-10px_#12305f80] ${i ? "rotate-[1.4deg]" : "-rotate-[1.6deg]"}`}>
                  <h3 className="font-body text-base font-semibold leading-8 tracking-normal text-muted">{s.who}</h3>
                  <p className="font-hand text-[1.35rem] font-medium leading-8">{s.work.map((l) => <span key={l} className="block">{l}</span>)}</p>
                  <svg viewBox="0 0 60 60" className="absolute -bottom-3 right-3 w-14 text-[#d3331f]" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" role="img" aria-label="Marked wrong: 0 out of 1">
                    <path d="M30 6C12 8 6 22 8 34S24 56 36 53 55 36 51 22 38 4 24 9" />
                    <path d="M22 20C26 26 36 36 40 42M40 19C34 27 26 35 20 42" />
                  </svg>
                </div>
                <p className="mt-9 text-2xl"><span className="mr-3 align-middle text-base font-semibold">The gap:</span><TornCard name={s.root} className="align-middle" /></p>
                <p className="mt-5 text-ink-2">{s.why} <strong className="text-ink">{s.fix}</strong></p>
              </article>
            ))}
          </div>
        </div>
        <TornEdge bottom />
      </section>

      <section id="how" className="scroll-mt-4 px-5 pb-20 pt-24 md:px-10 lg:pb-28 lg:pt-32" aria-labelledby="how-h">
        <div className="mx-auto max-w-6xl">
          <h2 id="how-h" className="max-w-[16ch] text-[clamp(2.1rem,4vw,3.5rem)] font-extrabold">From stuck to sorted, in order.</h2>
          <HowItWorks />
          <p className="mt-10 max-w-[60ch] text-lg lg:mt-14">
            Already got a question wrong? Skip the queue: photograph your working, and Mistake X-ray finds the line where it went wrong and starts from there.
          </p>
        </div>
      </section>

      <section className="band relative bg-card px-5 py-16 text-ink md:px-10 lg:py-24">
        <TornEdge />
        <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] lg:gap-20">
          <div aria-labelledby="faq-h" role="group">
            <h2 id="faq-h" className="text-[clamp(1.9rem,3.2vw,2.75rem)] font-extrabold">Questions</h2>
            <div className="mt-5 divide-y divide-line border-y border-line">
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <svg viewBox="0 0 20 20" className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-45" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M10 3v14M3 10h14" /></svg>
                  </summary>
                  <p className="max-w-[60ch] pb-5 leading-relaxed text-ink-2">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="sticky-note rotate-[1.2deg] self-start p-7 sm:p-8">
            <h2 className="text-3xl font-extrabold">See what your whole class is missing</h2>
            <p className="mt-4 leading-relaxed">Put a code on the board. Students join without a name and each finds their own gap. You see which gaps they share, on one map, so you know what to teach first.</p>
            <p className="mt-3 leading-relaxed">You get totals, never who got what.</p>
            <Link href="/try/class" className="btn btn-primary mt-5">See a made-up class</Link>
          </div>
        </div>
        <TornEdge bottom />
      </section>

      <section className="px-5 pb-20 pt-24 text-center md:px-10 lg:pb-28 lg:pt-32">
        <h2 className="text-[clamp(2.4rem,5vw,4.5rem)] font-extrabold">What are you stuck on?</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/try" className="btn btn-primary min-h-14 px-7 text-lg">Try a live diagnosis</Link>
          <Link href="/login" className="btn btn-soft min-h-14 px-6 text-lg">Use my own notes</Link>
        </div>
      </section>

      <footer className="flex flex-wrap justify-between gap-x-8 gap-y-2 px-5 pb-8 text-sm text-muted md:px-10">
        <p>AI answers can be wrong. Check them against your notes.</p>
        <p>Runs on Google Gemini, Supabase and Vercel, all on free plans.</p>
      </footer>
    </main>
  );
}
