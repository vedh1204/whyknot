import Link from "next/link";
import { STEP_LABEL, STEP_TITLE, stepHref, type FlowStep } from "@/lib/flow";

/** The single "what now" button at the end of every learning feature. */
export function NextStepBar({ mapId, step, nodeName, target, note }: { mapId: string; step: FlowStep; nodeName: string; target?: string | null; note?: string }) {
  return (
    <div className="card flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-6">
      <div className="flex-1 min-w-52">
        <p className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em]">
          {STEP_TITLE[step.feature](nodeName)}
        </p>
        {note && <p className="mt-1 text-muted">{note}</p>}
      </div>
      <Link href={stepHref(mapId, step, target)} className="btn btn-primary">
        {STEP_LABEL[step.feature]}
      </Link>
    </div>
  );
}
