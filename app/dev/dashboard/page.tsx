import { notFound } from "next/navigation";
import { NextMoveHero } from "@/components/dashboard/NextMoveHero";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";
import { nextMove } from "@/lib/focus";
import { LearnHeader } from "@/components/learn/LearnHeader";

// Development-only preview of the dashboard's opening screen with the sample map.
export default function DevDashboard() {
  if (process.env.NODE_ENV === "production") notFound();
  const map = { id: "sample", title: "Differential calculus", subjectName: "Maths", graph: demoGraph, mastery: demoMastery };
  return (
    <div>
      <NextMoveHero map={map} move={nextMove(map.graph, map.mastery)} />
      <LearnHeader mapId="sample" mapTitle="Differential calculus" kicker="Lesson" title="Fractions" status={<span className="state" data-state="broken">Gap</span>} step="lesson" targetName="Chain rule" />
      <NextMoveHero map={null} move={nextMove(null, {})} />
    </div>
  );
}
