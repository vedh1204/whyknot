import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export type JourneyStep = "rootcause" | "lesson" | "teachback" | "flaw" | "retest";
const STEPS: { key: JourneyStep; label: string }[] = [
  { key: "rootcause", label: "Find the cause" },
  { key: "lesson", label: "Learn it" },
  { key: "teachback", label: "Teach it back" },
  { key: "flaw", label: "Spot the mistake" },
  { key: "retest", label: "Try the original again" },
];

/** Where the student is in the loop. The current step sits on a slip of paper; finished ones are crossed off. */
export function JourneySteps({ current, targetName }: { current: JourneyStep; targetName?: string | null }) {
  const at = STEPS.findIndex((s) => s.key === current);
  const label = (s: (typeof STEPS)[number]) => (s.key === "retest" && targetName ? `Back to ${targetName}` : s.label);
  return (
    <nav aria-label="Your progress through this topic" className="mt-6">
      <p className="md:hidden">
        <span className="slip inline-block px-3 py-1.5 font-semibold">{label(STEPS[at])}</span>
        <span className="ml-3 text-muted">Step {at + 1} of {STEPS.length}</span>
      </p>
      <ol className="hidden flex-wrap items-center gap-x-7 gap-y-2 md:flex">
        {STEPS.map((s, i) => (
          <li key={s.key} aria-current={i === at ? "step" : undefined} className={i === at ? "slip -rotate-1 px-3.5 py-1.5 font-semibold" : i < at ? "text-muted line-through decoration-2" : "text-muted"}>
            <span className="sr-only">{i < at ? "Done: " : i === at ? "Now: " : "Later: "}</span>
            {label(s)}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The top of every learning screen: the topic, how it stands, and where this step sits in the loop. */
export function LearnHeader({
  mapId,
  mapTitle,
  kicker,
  title,
  status,
  step,
  targetName,
}: {
  mapId: string;
  mapTitle: string;
  kicker: string;
  title: string;
  status?: React.ReactNode;
  step: JourneyStep;
  targetName?: string | null;
}) {
  return (
    <header className="px-5 pt-4 md:px-10">
      <Link href={`/app/map/${mapId}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-muted underline-offset-4 hover:underline">
        <ArrowLeft size={18} aria-hidden /> {mapTitle}
      </Link>
      <h1 className="mt-1 text-[clamp(2.25rem,4.4vw,3.75rem)] font-extrabold tracking-[-0.04em] [overflow-wrap:anywhere]"><span className="sr-only">{kicker}: </span>{title}</h1>
      {status && <p className="mt-3">{status}</p>}
      <JourneySteps current={step} targetName={targetName} />
    </header>
  );
}
