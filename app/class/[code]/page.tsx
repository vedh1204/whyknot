import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand/Logo";
import { ClassFlow } from "@/components/classroom/ClassFlow";
import { JoinCard } from "@/components/classroom/JoinCard";
import { getSessionUser } from "@/lib/auth";
import { normaliseCode } from "@/lib/class";
import { classByCode, memberFor } from "@/lib/db/classes";
import { loadMap } from "@/lib/db/maps";
import { joinClass } from "./actions";

export const metadata: Metadata = { title: "Your class", robots: { index: false } };

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto min-h-dvh max-w-[1440px]">
      <header className="px-5 pt-5 md:px-10"><Link href="/" aria-label="Backtrack home" className="inline-flex min-h-11 items-center"><Wordmark /></Link></header>
      <div className="px-5 py-8 md:px-10">{children}</div>
    </main>
  );
}

export default async function StudentClassPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ code: typed }, { error }] = await Promise.all([params, searchParams]);
  const code = normaliseCode(typed);
  const room = code && (await classByCode(code));
  if (!room) redirect("/join?error=code");

  const user = await getSessionUser();
  const member = user ? await memberFor(room.id, user.id) : null;
  const loaded = member?.map_id ? await loadMap(member.map_id) : null;
  if (!member || !loaded) {
    if (!room.open && !member)
      return (
        <Shell>
          <section className="card max-w-xl p-6 sm:p-8">
            <h1 className="text-3xl font-extrabold">This class is closed</h1>
            <p className="mt-3 text-lg">Your teacher has stopped new students joining. You can still try Backtrack on sample notes.</p>
            <Link href="/try" className="btn btn-primary mt-5">Try a live diagnosis</Link>
          </section>
        </Shell>
      );
    return <Shell><JoinCard title={room.title} action={joinClass.bind(null, room.code)} error={error} /></Shell>;
  }
  return (
    <Shell>
      <ClassFlow
        code={room.code}
        mapId={loaded.map.id}
        subjectId={loaded.map.subject_id}
        graph={{ nodes: loaded.map.nodes, links: loaded.map.links }}
        mastery={loaded.mastery}
        result={member.finished_at && member.target_node ? { target: member.target_node, root: member.root_node } : null}
      />
    </Shell>
  );
}
