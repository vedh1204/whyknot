import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { EventRow, MapRow, MaterialRow, SubjectRow, TopicRow } from "@/lib/db/types";
import type { Mastery } from "@/lib/graph/types";
import { subjectProgress } from "@/lib/progress";
import { TopicList } from "@/components/subjects/TopicList";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { SubjectMenu } from "@/components/subjects/SubjectMenu";
import { MaterialsPanel } from "@/components/upload/MaterialsPanel";
import { SubjectExams } from "@/components/planner/SubjectExams";
import { SubjectMap } from "@/components/subjects/SubjectMap";

/** One subject: header, then the map (the study path), then notes, the topic checklist and exams. Pure layout, so it can be previewed with sample data. */
export function SubjectView({
  subject,
  topics,
  materials,
  map,
  mastery,
  events,
}: {
  subject: Pick<SubjectRow, "id" | "name" | "color" | "icon" | "published">;
  topics: TopicRow[];
  materials: MaterialRow[];
  map: MapRow | null;
  mastery: Record<string, Mastery>;
  events: EventRow[];
}) {
  const p = subjectProgress(topics, map ? map.nodes.map((n) => mastery[n.id] ?? "untested") : []);
  const notes = (
    <section aria-labelledby="notes-h" className="card min-w-0 p-5 sm:p-6">
      <h2 id="notes-h" className="text-2xl font-extrabold">{map ? "Your notes" : "Start with your notes"}</h2>
      <MaterialsPanel subjectId={subject.id} materials={materials} hasMap={Boolean(map)} topicTitles={topics.map((t) => t.title)} />
    </section>
  );
  const topicList = (
    <section aria-labelledby="topics-h" className="card min-w-0 p-5 sm:p-6">
      <h2 id="topics-h" className="text-2xl font-extrabold">Your checklist</h2>
      <p className="mb-4 mt-1 text-muted">Your own list, for ticking things off. It doesn&apos;t change the map.</p>
      <TopicList subjectId={subject.id} topics={topics} mastery={mastery} />
    </section>
  );
  return (
    <div className="px-5 pt-4 md:px-10">
      <Link href="/app/subjects" className="inline-flex items-center gap-1.5 font-semibold text-muted min-h-11">
        <ArrowLeft size={16} aria-hidden /> All subjects
      </Link>
      <header className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        <span className="grid place-items-center size-12 rounded sm:size-14 text-white shrink-0" style={{ background: subject.color }}>
          <SubjectIcon icon={subject.icon} size={24} />
        </span>
        <div className="min-w-0">
          <h1 className="text-[clamp(1.9rem,4vw,3.25rem)] font-extrabold tracking-[-0.04em] break-words">{subject.name}</h1>
          <p className="mt-1 text-muted">
            {p.total ? `${p.done} of ${p.total} topics ticked off` : "No topics yet"}{map ? `, ${p.masteredPct}% of the map understood` : ""}
          </p>
        </div>
        <SubjectMenu subjectId={subject.id} name={subject.name} published={subject.published} hasMap={Boolean(map)} />
      </header>

      {map && <SubjectMap mapId={map.id} title={map.title} graph={{ nodes: map.nodes, links: map.links }} mastery={mastery} />}

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {map ? topicList : notes}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <section aria-labelledby="exams-h" className="sticky-note min-w-0 p-5 sm:p-6">
            <h2 id="exams-h" className="mb-3 text-2xl font-extrabold">Exams and quizzes</h2>
            <SubjectExams subjectId={subject.id} subjectName={subject.name} events={events} />
          </section>
          {map ? notes : topicList}
        </div>
      </div>
    </div>
  );
}
