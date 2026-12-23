import type { CSSProperties } from "react";
import { Doodle } from "@/components/board/Doodle";
import type { Pen } from "@/components/board/doodles";

type Step = { title: string; body: string; draw: (p: Pen) => void };

const FLOW: Step[] = [
  {
    title: "Drop your notes", body: "A PDF or pasted text. It's read in your browser and the file stays private.",
    draw(p) { p.line([30, 4], [64, 4], [74, 14], [74, 56], [30, 56], [30, 4]); p.line([64, 4], [64, 14], [74, 14]); p.line([38, 24], [66, 24]); p.line([38, 34], [66, 34]); p.line([38, 44], [56, 44]); },
  },
  {
    title: "See the map", body: "Every idea on its own card, hanging from the ones it needs.",
    draw(p) { p.line([8, 4], [34, 4], [34, 20], [8, 20], [8, 4]); p.line([60, 4], [86, 4], [86, 20], [60, 20], [60, 4]); p.line([36, 38], [62, 38], [62, 54], [36, 54], [36, 38]); p.curve([21, 20], [24, 32], [36, 34], [46, 38]); p.curve([73, 20], [70, 32], [60, 34], [52, 38]); },
  },
  {
    title: "Find the tear", body: "A few questions, each asking how sure you are. It digs only where you're shaky.",
    draw(p) { p.line([46, 6], [18, 8], [20, 52], [44, 50], [50, 40], [43, 29], [51, 18], [46, 6]); p.line([62, 12], [88, 18], [80, 58], [56, 52], [62, 42], [55, 31], [64, 22], [62, 12]); },
  },
  {
    title: "Learn that piece", body: "A short lesson from your own pages, a worked example, then quick checks.",
    draw(p) { p.line([50, 14], [50, 54]); p.curve([50, 14], [36, 4], [22, 6], [10, 10]); p.curve([50, 14], [64, 4], [78, 6], [90, 10]); p.line([10, 10], [10, 50]); p.line([90, 10], [90, 50]); p.curve([10, 50], [24, 45], [38, 45], [50, 54]); p.curve([90, 50], [76, 45], [62, 45], [50, 54]); },
  },
  {
    title: "Teach it back", body: "Explain it to a curious classmate, typed or spoken. It notices what you skipped.",
    draw(p) { p.line([8, 6], [68, 6], [68, 34], [32, 34], [20, 46], [22, 34], [8, 34], [8, 6]); p.line([18, 16], [56, 16]); p.line([18, 25], [44, 25]); p.line([76, 22], [92, 22], [92, 46], [84, 46], [84, 56], [74, 46], [48, 46], [48, 40]); },
  },
  {
    title: "Spot the mistake", body: "Find the wrong step in someone's working. Passing turns the card green.",
    draw(p) { p.line([14, 10], [70, 10]); p.line([14, 30], [62, 30]); p.line([14, 50], [74, 50]); p.curve([8, 30], [10, 18], [40, 18], [70, 20], [74, 30], [68, 42], [34, 42], [10, 40], [8, 30]); p.line([82, 24], [92, 36]); p.line([92, 24], [82, 36]); },
  },
  {
    title: "Keep it", body: "One question after 1, 3, 7 and 14 days, so what you fixed stays fixed.",
    draw(p) { p.line([18, 10], [82, 10], [82, 56], [18, 56], [18, 10]); p.line([18, 22], [82, 22]); p.line([34, 4], [34, 14]); p.line([66, 4], [66, 14]); p.line([32, 40], [44, 50], [66, 28]); },
  },
];

/** How each card hangs: its tilt, and how far the string sags there. */
const HANG = [["-1.6deg", "6px"], ["1.1deg", "26px"], ["-.7deg", "26px"], ["1.8deg", "6px"], ["1deg", "10px"], ["-1.4deg", "30px"], ["1.2deg", "10px"]];

/** A line of string with cards pegged along it. It sags, so the cards in the middle hang lower. */
function Line({ steps, from }: { steps: Step[]; from: number }) {
  return (
    <li className="relative">
      <svg className="absolute inset-x-0 top-0 hidden h-12 w-full lg:block" viewBox="0 0 1200 48" preserveAspectRatio="none" fill="none" aria-hidden>
        <path d="M-20 6Q600 62 1220 6" stroke="#12305f" strokeOpacity=".35" strokeWidth="4" vectorEffect="non-scaling-stroke" transform="translate(0 5)" />
        <path d="M-20 6Q600 62 1220 6" stroke="#fff" strokeWidth="4" vectorEffect="non-scaling-stroke" />
        <path d="M-20 6Q600 62 1220 6" stroke="#e2432f" strokeWidth="4" strokeDasharray="3 9" vectorEffect="non-scaling-stroke" />
      </svg>
      <ol start={from + 1} className={`relative grid gap-4 lg:gap-7 ${steps.length === 4 ? "lg:grid-cols-4" : "lg:mx-[11%] lg:grid-cols-3"}`}>
        {steps.map((s, i) => (
          <li key={s.title} className="lg:mt-(--drop)" style={{ "--tilt": HANG[from + i][0], "--drop": HANG[from + i][1] } as CSSProperties}>
            <div className="card relative grid content-start gap-x-4 p-4 max-lg:grid-cols-[84px_minmax(0,1fr)] max-lg:items-center lg:origin-top lg:rotate-(--tilt) lg:px-5 lg:pb-6 lg:pt-7">
              <span className="absolute -top-3 left-1/2 hidden h-8 w-3 -translate-x-1/2 rounded-[2px] bg-[#e9c07a] shadow-[inset_-3px_0_0_#c9994d,0_3px_4px_#12305f59] lg:block" aria-hidden />
              <Doodle draw={s.draw} className="w-full lg:mx-auto lg:w-[72%]" />
              <div>
                <h3 className="font-hand text-xl font-bold leading-tight tracking-normal lg:mt-4">{from + i + 1}. {s.title}</h3>
                <p className="mt-1 text-ink-2">{s.body}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </li>
  );
}

/** The whole loop, pegged up in order. */
export function HowItWorks() {
  return (
    <ol className="mt-10 grid gap-4 lg:mt-14 lg:gap-12">
      <Line steps={FLOW.slice(0, 4)} from={0} />
      <Line steps={FLOW.slice(4)} from={4} />
    </ol>
  );
}
