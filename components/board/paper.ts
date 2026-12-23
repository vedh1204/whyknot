import * as THREE from "three";
import type { CardState } from "@/lib/graph/power";
import { draw, type Pen } from "./doodles";

const INK = "#221b2b";
/** Clear space around each sheet, so its hand-cut edge has room to wander. */
export const BLEED = 6;
/** How far the pale core sticks out where a card is torn. */
const CORE = 6;

/** Steady "random" numbers: the same card is cut the same way every time. */
export function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export type Part = "whole" | "left" | "right";
export type Sheet = { id: string; name: string; w: number; h: number; font: string; paper: string; /** Not in the student's notes: a dashed pencil edge. */ loose: boolean };

/** One card as a picture: cut paper, a marker drawing and the topic's name. `part` is one side of a torn card. */
export function sheet({ id, name, w, h, font, paper, loose }: Sheet, state: CardState, part: Part, sharp: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = Math.round((w + BLEED * 2) * sharp);
  c.height = Math.round((h + BLEED * 2) * sharp);
  const x = c.getContext("2d")!;
  x.scale(sharp, sharp);
  x.translate(BLEED, BLEED);

  if (part !== "whole") {
    x.save();
    side(x, id, w, h, part, part === "right" ? -CORE : 0);
    x.clip();
  }
  const rnd = seeded(id);
  // Four cuts with scissors: nearly straight, never quite square.
  const corner = () => (rnd() - 0.5) * 5;
  const cut: [number, number][] = [[corner(), corner()], [w + corner(), corner()], [w + corner(), h + corner()], [corner(), h + corner()]];
  x.beginPath();
  cut.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fillStyle = paper;
  x.fill();
  x.save();
  x.clip();
  // Fibres in the paper.
  for (let i = 0; i < 240; i++) {
    x.strokeStyle = rnd() > 0.5 ? "#ffffff30" : "#4a2f1014";
    x.lineWidth = 0.6;
    const [a, b, t] = [rnd() * w, rnd() * h, rnd() * 6.3];
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(a + Math.cos(t) * 5, b + Math.sin(t) * 5);
    x.stroke();
  }
  x.restore();

  if (loose) {
    x.strokeStyle = `${INK}8c`;
    x.lineWidth = 1.3;
    x.setLineDash([5, 4]);
    x.strokeRect(5, 5, w - 10, h - 10);
    x.setLineDash([]);
  }

  // The name sits along the bottom; the drawing takes what's left.
  x.fillStyle = x.strokeStyle = INK;
  let size = Math.min(18, w * 0.125);
  const set = () => (x.font = `650 ${size}px ${font}`);
  const shrink = () => {
    size -= 0.5;
    set();
  };
  set();
  const room = w - 16;
  let lines = [name];
  while (x.measureText(name).width > room && size > 14.5) shrink();
  if (x.measureText(name).width > room) lines = wrap(x, name);
  while (lines.some((l) => x.measureText(l).width > room) && size > 9) shrink();
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  lines.forEach((l, i) => x.fillText(l, w / 2, h - 9 - (lines.length - 1 - i) * size * 1.02));

  const top = 15;
  const high = h - 13 - lines.length * size * 1.05 - top;
  const k = Math.min(high / 60, (w * 0.72) / 100);
  x.save();
  x.translate(w / 2 - 50 * k, top + (high - 60 * k) / 2);
  x.scale(k, k);
  draw(id, name, pen(x, rnd, 2.3 / k, font));
  x.restore();

  if (state === "lit") {
    // A quick tick, so green is never the only sign that a topic is understood.
    x.lineWidth = 3.2;
    x.lineCap = x.lineJoin = "round";
    x.beginPath();
    x.moveTo(w - 25, 17);
    x.lineTo(w - 19, 24);
    x.lineTo(w - 9, 9);
    x.stroke();
  }
  if (part !== "whole") {
    x.restore();
    // The pale core of the paper sticks out along the rip, on one side only, clear of the words.
    x.save();
    x.globalCompositeOperation = "source-atop";
    if (part === "right") {
      side(x, id, w, h, "left", 0);
      x.fillStyle = "#fff6ee";
      x.fill();
    }
    x.restore();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The area left or right of the rip. `grow` moves the rip sideways. */
function side(x: CanvasRenderingContext2D, id: string, w: number, h: number, part: "left" | "right", grow: number) {
  const rnd = seeded(`${id}/rip`);
  const far = part === "left" ? -BLEED * 2 : w + BLEED * 2;
  x.beginPath();
  x.moveTo(far, -BLEED * 2);
  const steps = 13;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const at = w * (0.55 - 0.1 * t) + Math.sin(t * 7) * w * 0.022 + (rnd() - 0.5) * 7;
    x.lineTo(at + grow * (0.5 + rnd()), -BLEED * 2 + t * (h + BLEED * 4));
  }
  x.lineTo(far, h + BLEED * 2);
  x.closePath();
}

function wrap(x: CanvasRenderingContext2D, name: string): string[] {
  const words = name.split(" ");
  if (words.length < 2) return [name];
  let best = [name], widest = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const wide = Math.max(...pair.map((p) => x.measureText(p).width));
    if (wide < widest) [best, widest] = [pair, wide];
  }
  return best;
}

function pen(x: CanvasRenderingContext2D, rnd: () => number, width: number, font: string): Pen {
  const w = () => (rnd() - 0.5) * 1.3;
  x.lineCap = x.lineJoin = "round";
  x.lineWidth = width;
  const path = (points: [number, number][]) => {
    x.beginPath();
    x.moveTo(points[0][0] + w() / 2, points[0][1] + w() / 2);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      x.quadraticCurveTo((a[0] + b[0]) / 2 + w() * 1.4, (a[1] + b[1]) / 2 + w() * 1.4, b[0] + w() / 2, b[1] + w() / 2);
    }
    x.stroke();
  };
  const p: Pen = {
    line: (...points) => path(points),
    dashed: (...points) => {
      x.setLineDash([width * 1.4, width * 2.2]);
      path(points);
      x.setLineDash([]);
    },
    curve: (...points) => {
      x.beginPath();
      x.moveTo(...points[0]);
      for (let i = 1; i < points.length - 1; i++) {
        const [a, b] = [points[i], points[i + 1]];
        const last = i === points.length - 2;
        x.quadraticCurveTo(a[0], a[1], last ? b[0] : (a[0] + b[0]) / 2, last ? b[1] : (a[1] + b[1]) / 2);
      }
      x.stroke();
    },
    ring: (cx, cy, r, from = 0, to = Math.PI * 2) => {
      x.beginPath();
      // A full circle overshoots a little, the way it does by hand.
      if (from === 0 && to === Math.PI * 2) x.ellipse(cx, cy, r, r * 0.97, 0, -1.2, Math.PI * 2 - 1.05);
      else x.arc(cx, cy, r, from, to);
      x.stroke();
    },
    dot: (cx, cy, r = 3) => {
      x.beginPath();
      x.arc(cx, cy, r, 0, 7);
      x.fill();
    },
    arrow: (x0, y0, x1, y1) => {
      const a = Math.atan2(y1 - y0, x1 - x0);
      path([[x0, y0], [x1, y1]]);
      for (const s of [-0.55, 0.55]) path([[x1, y1], [x1 - Math.cos(a + s) * 7, y1 - Math.sin(a + s) * 7]]);
    },
    hatch: (x0, y0, x1, y1) => {
      for (let y = y0 + 6; y < y1; y += 8) path([[x0, y], [x1, y - 5]]);
    },
    text: (words, cx, cy, size) => {
      x.font = `600 ${size}px ${font}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(words, cx, cy);
    },
  };
  return p;
}

/** A strip of tape with torn ends. */
export function tape(sharp: number, color: string): THREE.CanvasTexture {
  const [w, h] = [58, 19];
  const c = document.createElement("canvas");
  c.width = w * sharp;
  c.height = h * sharp;
  const x = c.getContext("2d")!;
  x.scale(sharp, sharp);
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(2, 0);
  for (let i = 0; i <= 6; i++) x.lineTo(w - (i % 2 ? 3 : 0), (h * i) / 6);
  for (let i = 6; i >= 0; i--) x.lineTo(i % 2 ? 3 : 0, (h * i) / 6);
  x.fill();
  x.fillStyle = "#ffffff38";
  x.fillRect(4, 3, w - 9, 2.5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Twisted yarn: slanted strands that repeat along the string. */
export function yarn(main: string, strand: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d")!;
  x.fillStyle = main;
  x.fillRect(0, 0, 32, 32);
  x.strokeStyle = strand;
  x.lineWidth = 7;
  for (const s of [-32, 0, 32]) {
    x.beginPath();
    x.moveTo(s, 34);
    x.lineTo(s + 32, -2);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
