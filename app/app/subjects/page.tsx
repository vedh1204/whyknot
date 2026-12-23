import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/AppShell";
import { AddSubjectButton } from "@/components/subjects/AddSubjectDialog";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { createServerSupabase } from "@/lib/supabase/server";
import { subjectProgress } from "@/lib/progress";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  await requireUser("/app/subjects");
  const supabase = await createServerSupabase();
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, name, color, icon, published, topics(status), maps(id)")
    .order("created_at", { ascending: true });

  const list = subjects ?? [];

  return (
    <>
      <PageHeader
        title="Subjects"
        sub="Your notes, map and checklist for each class."
        action={<AddSubjectButton primary={list.length === 0} />}
      />
      <div className="px-5 md:px-10">
        {list.length === 0 ? (
          <div className="print-card mt-4 max-w-xl p-8">
            <h2 className="text-2xl font-extrabold">Start with one subject</h2>
            <p className="mt-2 text-muted">
              Add the subject you&apos;re most worried about. Then drop in your notes and Backtrack finds the topics for you.
            </p>
          </div>
        ) : (
          <ul className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => {
              const p = subjectProgress((s.topics as { status: string }[]) ?? []);
              const hasMap = ((s.maps as { id: string }[]) ?? []).length > 0;
              return (
                <li key={s.id}>
                  <Link href={`/app/subjects/${s.id}`} className="card pinned group flex h-full min-h-44 flex-col p-6 pt-9 transition-[rotate] duration-200 [transform-origin:50%_17px] hover:rotate-[1.2deg]">
                    <span className="grid size-11 shrink-0 place-items-center rounded text-white" style={{ background: s.color }}><SubjectIcon icon={s.icon} size={20} /></span>
                    <span className="mt-4 block font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere]">{s.name}</span>
                    <span className="mt-auto block pt-3 text-muted">{p.total ? `${p.done} of ${p.total} topics done` : "No topics yet"}{hasMap ? ", map ready" : ""}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
