import type { CardState } from "@/lib/graph/power";

export const STATE: Record<CardState, string> = { lit: "Understood", shaky: "Shaky", open: "Ready to learn", cut: "Blocked", broken: "Gap" };
