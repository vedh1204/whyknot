import type { Power } from "@/lib/graph/power";

/** A colour scheme for the whole screen: the wall, the string and the card papers. */
export type Look = {
  wall: string;
  quiet: string;
  act: string;
  actHover: string;
  string: string;
  strand: string; // the second colour twisted into the string
  limp: string;
  pin: string;
  tape: string;
  shadow: string;
  paper: Record<Power, string>;
};

export const LOOKS = {
  blue: {
    wall: "#6fa8f0", quiet: "#1f2f52", act: "#221b2b", actHover: "#43364f",
    string: "#ffffff", strand: "#e2432f", limp: "#c3cfe4", pin: "#e2432f", tape: "#ffe27ae6", shadow: "#12305f",
    paper: { lit: "#9bdc6e", open: "#ffffff", cut: "#d3b083", broken: "#ff6a4d" },
  },
  yellow: {
    wall: "#ffc52e", quiet: "#54400c", act: "#221b2b", actHover: "#43364f",
    string: "#2f45d8", strand: "#1b2a94", limp: "#8d8369", pin: "#e2432f", tape: "#ffffffc4", shadow: "#7a4a00",
    paper: { lit: "#7fd08a", open: "#ffffff", cut: "#cfc4b0", broken: "#ff6a4d" },
  },
  pink: {
    wall: "#ffa9c0", quiet: "#5a2338", act: "#221b2b", actHover: "#43364f",
    string: "#2f45d8", strand: "#1b2a94", limp: "#a77d95", pin: "#2f45d8", tape: "#fff2a8e6", shadow: "#7c1f43",
    paper: { lit: "#8fd97c", open: "#ffffff", cut: "#d8b48c", broken: "#f2452f" },
  },
} satisfies Record<string, Look>;
export type LookName = keyof typeof LOOKS;
