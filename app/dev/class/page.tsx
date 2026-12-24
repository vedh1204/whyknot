"use client";

import { ClassControls } from "@/components/classroom/ClassControls";
import { Finished } from "@/components/classroom/ClassFlow";
import { ClassView } from "@/components/classroom/ClassView";
import { JoinCard } from "@/components/classroom/JoinCard";
import { NewClassForm } from "@/components/classroom/NewClassForm";
import { classSummary } from "@/lib/class";
import { demoGraph } from "@/lib/demo/calculus";
import { sampleClass } from "@/lib/demo/class";

const name = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;
const view = (n: number) => classSummary(demoGraph, sampleClass.slice(0, n));

// Development-only preview of the class screens that need an account, with made-up data.
export default function DevClass() {
  return (
    <>
      <ClassView title="Sample: with a code" graph={demoGraph} summary={classSummary(demoGraph, sampleClass)} mapId="demo" side={<ClassControls classId="demo" code="SAMPL2" open />} />
      <ClassView title="Sample: nobody yet" graph={demoGraph} summary={view(0)} side={<ClassControls classId="demo" code="SAMPL2" open={false} />} />
      <ClassView title="Sample: two finished" graph={demoGraph} summary={view(2)} />
      <div className="grid gap-12 px-5 py-8 md:px-10">
        <section className="print-card max-w-2xl p-6 sm:p-8"><NewClassForm maps={[{ id: "demo", label: "Calculus: Differentiation" }]} /></section>
        <JoinCard title="Calculus, set 2" action={async () => {}} error="signin" />
        <Finished mapId="demo" result={{ target: "slope", root: "fractions" }} fixed={false} name={name} />
        <Finished mapId="demo" result={{ target: "slope", root: "fractions" }} fixed name={name} />
        <Finished mapId="demo" result={{ target: "slope", root: null }} fixed={false} name={name} />
      </div>
    </>
  );
}
