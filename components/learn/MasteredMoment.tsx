import { TornCard } from "@/components/ui/TornCard";

/** The topic's torn card, taped back together, and what that opens up. Those topics are ready to study, not already known. */
export function MasteredMoment({ nodeName, opens, target, retested = false }: {
  nodeName: string; opens: string[]; target?: string | null; retested?: boolean;
}) {
  const shown = opens.slice(0, 4);
  return (
    <div className="grid justify-items-start gap-6 py-4" role="status">
      <p className="text-[clamp(2.25rem,5vw,3.75rem)]"><span className="sr-only">You fixed </span><TornCard name={nodeName} mended /></p>
      <div className="min-w-0 max-w-[56ch] text-lg">
        <p className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-extrabold leading-tight tracking-[-0.035em]">Taped back together.</p>
        <p className="mt-2">{target
          ? retested ? `You solved a new question on ${target}, too.` : `You're one step closer to ${target}.`
          : retested ? "You solved the new question, and you were sure of it." : "You spotted the mistakes and showed you understand the idea."}</p>
        {opens.length > 0 && (
          <>
            <p className="mt-5 font-bold">{opens.length === 1 ? "This is free to learn now:" : `${opens.length} topics are free to learn now:`}</p>
            <ul className="mt-3 flex flex-wrap gap-2.5">
              {shown.map((n) => <li key={n} className="slip px-3.5 py-2 font-hand font-semibold">{n}</li>)}
              {opens.length > shown.length && <li className="self-center">and {opens.length - shown.length} more</li>}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
