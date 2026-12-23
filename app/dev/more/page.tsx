"use client";

import { PlannerView } from "@/components/planner/PlannerView";
import { XRay } from "@/components/learn/XRay";
import { AccessibilityPanel } from "@/components/settings/AccessibilityPanel";
import { AccountPanel, DemoPanel, LanguagePanel } from "@/components/settings/SettingsPanels";
import { PageHeader } from "@/components/shell/AppShell";
import { AddSubjectButton } from "@/components/subjects/AddSubjectDialog";
import { toDateKey } from "@/lib/planner";

const day = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};
const at = (n: number) => `${toDateKey(day(n))}T09:00:00`;

// Development-only preview of the planner, X-ray and settings with sample data. Its buttons need an account to save.
export default function DevMore() {
  const subjects = [{ id: "s1", name: "Calculus", color: "#4349b8" }, { id: "s2", name: "Biology", color: "#23845f" }];
  return (
    <>
      <PageHeader title="Planner" sub="Exam dates, quizzes and what to do next, in one place." action={<AddSubjectButton />} />
      <div className="px-5 md:px-10">
        <PlannerView
          subjects={subjects}
          events={[
            { id: "e1", subject_id: "s1", kind: "quiz", title: "Chain rule quiz", starts_at: at(2) },
            { id: "e2", subject_id: "s1", kind: "exam", title: "Calculus mid-term (Paper 1, non-calculator)", starts_at: at(5) },
            { id: "e3", subject_id: "s2", kind: "deadline", title: "Cell report", starts_at: at(5) },
          ]}
          todos={[
            { id: "t1", title: "Study Fractions", due_date: toDateKey(day(0)), subject_id: "s1", topic_id: null, done: false, created_at: at(0) },
            { id: "t2", title: "Study Slope", due_date: toDateKey(day(1)), subject_id: "s1", topic_id: null, done: false, created_at: at(0) },
            { id: "t3", title: "Print past paper", due_date: null, subject_id: null, topic_id: null, done: true, created_at: at(0) },
          ]}
        />
      </div>
      <PageHeader title="Mistake X-ray" sub="Photograph a question you got wrong. Backtrack finds the line where it broke, and the idea behind it." />
      <div className="px-5 md:px-10"><XRay maps={[{ id: "m1", label: "Calculus" }]} defaultMapId="m1" /></div>
      <PageHeader title="Settings" />
      <div className="grid max-w-3xl gap-6 px-5 md:px-10"><AccountPanel isGuest email={null} /><AccessibilityPanel /><LanguagePanel /><DemoPanel /></div>
    </>
  );
}
