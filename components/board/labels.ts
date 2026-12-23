import type { Power } from "@/lib/graph/power";

export const STATE: Record<Power, string> = { lit: "Understood", open: "Ready to learn", cut: "Blocked", broken: "Gap" };
