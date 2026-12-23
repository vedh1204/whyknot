import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { isoDaysAgo, nextExams } from "@/lib/planner";
import { subjectProgress } from "@/lib/progress";
import type { EventRow, TodoRow, MapRow, MasteryRow } from "@/lib/db/types";
import { Countdown, LocalDay } from "@/components/planner/Countdown";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { TodayTodos } from "@/components/dashboard/TodayTodos";
import { GuestBanner } from "@/components/dashboard/GuestBanner";
import { loadDueReviews } from "@/lib/db/reviews";
import { studyFocus } from "@/lib/focus";
import { NextMoveHero, type HeroMap } from "@/components/dashboard/NextMoveHero";

export const metadata: Metadata = { title: "Today" };

export default async function Dashboard() {
  const user = await requireUser("/app");
  const supabase = await createServerSupabase();
  const [{ data: subjects }, { data: events }, { data: todos }, due] = await Promise.all([
    supabase.from("subjects").select("id, name, color, icon, topics(status), maps(id, created_at)").order("created_at"),
    supabase.from("events").select("id, subject_id, kind, title, starts_at").gte("starts_at", isoDaysAgo(1)).order("starts_at").limit(20),
    supabase.from("todos").select("id, title, due_date, subject_id, topic_id, done, created_at").eq("done", false).order("due_date", { nullsFirst: false }).limit(8),
    loadDueReviews(),
  ]);
  const subs = subjects ?? [];
  const exams = nextExams((events ?? []) as EventRow[], new Date(), 3);
  const next = exams[0];
  const ids = subs.flatMap((s) => [...s.maps].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 1).map((m) => m.id));
  const { data: current, error } = ids.length
    ? await supabase.from("maps").select("id, subject_id, title, nodes, links, mastery(node_id, state, review_due)").in("id", ids).order("created_at", { ascending: false })
    : { data: [], error: null };
  if (error) throw error;
  type Current = Pick<MapRow, "id" | "subject_id" | "title" | "nodes" | "links"> & {
    mastery: (Pick<MasteryRow, "node_id" | "state"> & { review_due: string | null })[];
  };
  const maps = (current ?? []) as Current[];
  const { map, move } = studyFocus<HeroMap>(maps.map((m) => ({
    id: m.id, title: m.title, subjectName: subs.find((s) => s.id === m.subject_id)?.name ?? "",
    graph: { nodes: m.nodes, links: m.links },
    mastery: Object.fromEntries(m.mastery.map((r) => [r.node_id, r.state])),
  })));
  const upcoming = maps.flatMap((m) => m.mastery.flatMap((r) => {
    const name = m.nodes.find((n) => n.id === r.node_id)?.name;
    return r.review_due && name ? [{ name, iso: r.review_due }] : [];
  })).sort((a, b) => Date.parse(a.iso) - Date.parse(b.iso))[0];

  return (
    <>
      {user.isGuest && (
        <div className="px-5 pt-3 md:px-10">
          <GuestBanner />
        </div>
      )}
      <NextMoveHero map={map} move={move} due={due.map((r) => r.name)} upcoming={upcoming} subject={subs.at(-1)?.id} />

      <div className="grid items-start gap-x-10 gap-y-12 px-5 pb-6 pt-12 md:px-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="subj-h">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="subj-h" className="text-3xl font-extrabold">Your subjects</h2>
            <Link href="/app/subjects" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">See all</Link>
          </div>
          {subs.length === 0 ? (
            <p className="mt-3 max-w-[52ch] text-lg">Start with one class and a chapter you find difficult. Your maps and topic lists will show up here.</p>
          ) : (
            <ul className="card mt-4 divide-y divide-line px-5 sm:px-6">
              {subs.map((s) => {
                const p = subjectProgress((s.topics as { status: string }[]) ?? []);
                const hasMap = ((s.maps as { id: string }[]) ?? []).length > 0;
                return (
                  <li key={s.id}>
                    <Link href={`/app/subjects/${s.id}`} className="group flex min-h-18 items-center gap-4 py-3.5">
                      <span className="grid size-11 shrink-0 place-items-center rounded text-white" style={{ background: s.color }}><SubjectIcon icon={s.icon} size={20} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-xl font-extrabold tracking-[-0.03em] underline-offset-4 group-hover:underline">{s.name}</span>
                        <span className="block text-muted">{hasMap ? "Map ready" : "No map yet"}</span>
                      </span>
                      <span className="whitespace-nowrap text-muted">{p.total ? <><strong className="text-ink">{p.done}</strong> of {p.total} done</> : "No topics yet"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="soon-h" className="sticky-note -rotate-[.6deg] p-6 sm:p-7">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="soon-h" className="text-2xl font-extrabold">To do</h2>
            <Link href="/app/planner" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Planner</Link>
          </div>
          {next ? (
            <ul className="mt-2 grid gap-1.5 border-b border-line pb-4">
              {exams.map((e) => (
                <li key={e.id} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate"><strong>{e.title}</strong> <span className="text-muted"><LocalDay iso={e.starts_at} /></span></span>
                  <Countdown iso={e.starts_at} className="shrink-0 font-bold" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">No exams on the calendar.</p>
          )}
          <TodayTodos todos={(todos ?? []) as TodoRow[]} subjects={subs.map((s) => ({ id: s.id, name: s.name, color: s.color }))} />
        </section>
      </div>
    </>
  );
}
