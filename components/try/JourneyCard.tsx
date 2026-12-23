import type { Journey } from "@/lib/journey";

/** The end of the demo: before, practised and after, all from the student's own answers. */
export function JourneyCard({ j, nextLabel, onNext, success }: { j: Journey; nextLabel: string | null; onNext: () => void; success?: React.ReactNode }) {
  return (
    <section aria-labelledby="journey-h">
      <h2 id="journey-h" className={success ? "sr-only" : "text-[clamp(1.9rem,3.6vw,2.9rem)] font-extrabold"}>{j.headline}</h2>
      {success}
      <dl className="card mt-6 grid gap-x-5 gap-y-4 p-6 text-[1.05rem] sm:grid-cols-[7rem_1fr]">
        <dt className="font-bold">Before</dt>
        <dd className="max-sm:-mt-2">
          {j.before}
          {j.why && <span className="block mt-1 text-muted">From your answers: {j.why}</span>}
        </dd>
        <dt className="font-bold">Practised</dt>
        <dd className="max-sm:-mt-2">{j.practised}</dd>
        <dt className="font-bold">After</dt>
        <dd className="max-sm:-mt-2">
          <ul className="grid gap-1">
            {j.after.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </dd>
      </dl>
      {j.note && <p className="mt-6 text-lg font-semibold">{j.note}</p>}
      {nextLabel && <button className="btn btn-primary mt-6 min-h-14 px-8 text-lg" onClick={onNext}>{nextLabel}</button>}
    </section>
  );
}
