import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/AppShell";
import { NewClassForm } from "@/components/classroom/NewClassForm";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Class" };

export default async function ClassesPage() {
  await requireUser("/app/class");
  const supabase = await createServerSupabase();
  const [{ data: classes }, { data: maps }] = await Promise.all([
    supabase.from("classes").select("id, title, code, open").order("created_at", { ascending: false }),
    supabase.from("maps").select("id, title, subjects(name)").order("created_at", { ascending: false }),
  ]);
  const choices = (maps ?? []).map((m) => ({ id: m.id, label: `${(m.subjects as unknown as { name: string } | null)?.name ?? "Notes"}: ${m.title}` }));
  return (
    <>
      <PageHeader title="Class" sub="Give students a code. Each one finds their own gap, and you see which gaps the class shares." />
      <div className="grid gap-8 px-5 pb-12 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,.8fr)] lg:items-start">
        <section className="print-card p-6 sm:p-8" aria-labelledby="new-h">
          <h2 id="new-h" className="mb-5 text-2xl font-extrabold">New class</h2>
          {choices.length ? <NewClassForm maps={choices} /> : (
            <>
              <p>A class works from one of your maps. Add your notes first and Backtrack will build it.</p>
              <Link href="/app/subjects" className="btn btn-primary mt-5">Add a subject</Link>
            </>
          )}
        </section>
        <div className="grid gap-8">
          {(classes ?? []).length > 0 && (
            <section aria-labelledby="yours-h">
              <h2 id="yours-h" className="mb-3 text-2xl font-extrabold">Your classes</h2>
              <ul className="card divide-y divide-line">
                {classes!.map((c) => (
                  <li key={c.id}>
                    <Link href={`/app/class/${c.id}`} className="flex min-h-14 flex-wrap items-center gap-x-4 px-5 py-3 hover:bg-paper-2">
                      <span className="flex-1 font-bold">{c.title}</span>
                      <span className="text-muted">{c.open ? c.code : "Closed"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="sticky-note rotate-[.8deg] p-6" aria-labelledby="see-h">
            <h2 id="see-h" className="text-2xl font-extrabold">What you&apos;ll see</h2>
            <p className="mt-3 leading-relaxed">Totals for the class, once three students have finished. Never who got what: students join without a name, and Backtrack doesn&apos;t show you one person&apos;s answers.</p>
            <Link href="/try/class" className="mt-3 inline-flex min-h-11 items-center font-bold underline underline-offset-4">See a made-up class</Link>
          </section>
        </div>
      </div>
    </>
  );
}
