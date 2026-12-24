import type { Member } from "@/lib/class";
import type { Mastery } from "@/lib/graph/types";

// A made-up class of 28 on the sample calculus map, for the public preview. Nobody real.
const group = (count: number, target: string, root: string | null, mastery: Record<string, Mastery>): Member[] =>
  Array.from({ length: count }, () => ({ target, root, finished: true, mastery }));

export const sampleClass: Member[] = [
  ...group(5, "slope", "fractions", { slope: "gap", fractions: "gap", algebra: "green", graphs: "green" }),
  ...group(4, "rate-of-change", "fractions", { "rate-of-change": "gap", slope: "gap", fractions: "gap", algebra: "green", graphs: "green" }),
  ...group(2, "slope", "fractions", { slope: "amber", fractions: "green", algebra: "green", graphs: "green" }),
  ...group(4, "chain-rule", "composition", { "chain-rule": "gap", composition: "gap", functions: "green", derivative: "green" }),
  ...group(3, "slope", "graphs", { slope: "gap", graphs: "gap", functions: "green", fractions: "green", algebra: "green" }),
  ...group(4, "limits", null, { limits: "green" }),
  ...group(3, "derivative", null, { derivative: "green" }),
  ...group(3, "chain-rule", null, { "chain-rule": "green", composition: "green" }),
];
