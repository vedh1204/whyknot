import type { CardState } from "@/lib/graph/power";

export type StateWords = Record<CardState, string>;

export const STATE: StateWords = { lit: "Understood", shaky: "Shaky", open: "Ready to learn", cut: "Blocked", broken: "Gap" };
/** The same colours when the board shows a whole class. */
export const CLASS_STATE: StateWords = { lit: "Most understand it", shaky: "Mixed, or few asked", open: "Not asked", cut: "Blocked", broken: "Shared gap" };
