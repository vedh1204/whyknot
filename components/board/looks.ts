import type { CardState } from "@/lib/graph/power";

/** The colours of everything drawn in 3D. The page's own colours are in globals.css; --wall, --shade and the papers must match these. */
export const LOOK = {
  string: "#ffffff",
  strand: "#e2432f", // the second colour twisted into the string
  limp: "#c3cfe4",
  mark: "#ff5b43", // string on the path back
  pin: "#e2432f",
  tape: "#ffe27ae6",
  shadow: "#12305f",
  paper: { lit: "#9bdc6e", shaky: "#ffe27a", open: "#ffffff", cut: "#d3b083", broken: "#ff6a4d" } satisfies Record<CardState, string>,
};
