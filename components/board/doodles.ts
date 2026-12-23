/**
 * Marker drawings, one per topic, on a 100 by 60 sheet. Each shows the idea itself, not an icon of it.
 * A topic without a drawing gets a few ruled lines, like a note nobody has illustrated yet.
 */
export type Pen = {
  /** A stroke through these points, with the slight wobble of a hand. */
  line(...points: [number, number][]): void;
  dashed(...points: [number, number][]): void;
  curve(...points: [number, number][]): void;
  ring(x: number, y: number, r: number, from?: number, to?: number): void;
  dot(x: number, y: number, r?: number): void;
  arrow(x0: number, y0: number, x1: number, y1: number): void;
  hatch(x0: number, y0: number, x1: number, y1: number): void;
  text(words: string, x: number, y: number, size: number): void;
};

const hump: [number, number][] = [[10, 52], [26, 40], [44, 20], [60, 14], [78, 22], [92, 40]];

const DRAW: Record<string, (p: Pen) => void> = {
  fractions(p) {
    p.ring(50, 30, 26);
    p.line([50, 4], [50, 56]);
    p.line([24, 30], [76, 30]);
    p.line([28, 25], [46, 8]);
    p.line([28, 35], [46, 53]);
    p.line([33, 34], [47, 46]);
    p.line([54, 53], [72, 35]);
    p.line([54, 45], [65, 34]);
  },
  algebra(p) {
    p.line([50, 12], [50, 54]);
    p.line([38, 55], [62, 55]);
    p.line([18, 18], [82, 18]);
    p.line([18, 18], [8, 38], [28, 38], [18, 18]);
    p.line([82, 18], [72, 38], [92, 38], [82, 18]);
    p.text("x", 18, 33, 13);
    p.text("3", 82, 33, 13);
  },
  functions(p) {
    p.line([34, 12], [66, 12], [66, 48], [34, 48], [34, 12]);
    p.text("f", 50, 31, 24);
    p.arrow(6, 30, 29, 30);
    p.arrow(71, 30, 95, 30);
  },
  graphs(p) {
    p.arrow(14, 55, 14, 4);
    p.arrow(8, 50, 94, 50);
    p.curve([16, 40], [28, 22], [42, 18], [54, 34], [68, 38], [86, 10]);
  },
  slope(p) {
    p.line([12, 52], [88, 8]);
    p.dashed([30, 42], [70, 42]);
    p.dashed([70, 42], [70, 19]);
    p.dot(30, 42);
    p.dot(70, 18.5);
  },
  "rate-of-change"(p) {
    p.ring(50, 46, 36, Math.PI, 0);
    for (const a of [0.12, 0.5, 0.88]) {
      const [c, s] = [Math.cos(Math.PI * (1 + a)), Math.sin(Math.PI * (1 + a))];
      p.line([50 + c * 29, 46 + s * 29], [50 + c * 36, 46 + s * 36]);
    }
    p.line([50, 46], [72, 24]);
    p.dot(50, 46, 3.4);
  },
  limits(p) {
    p.curve([8, 50], [22, 42], [36, 30], [45, 26]);
    p.curve([92, 6], [78, 12], [64, 20], [55, 24]);
    p.ring(50, 25, 4.4);
    p.dashed([50, 34], [50, 56]);
  },
  secant(p) {
    p.curve(...hump);
    p.line([8, 58], [84, 1]);
    p.dot(29, 41.5);
    p.dot(66, 14.5);
  },
  tangent(p) {
    p.curve(...hump);
    p.line([14, 41], [80, -2]);
    p.dot(44, 20.5);
  },
  derivative(p) {
    p.text("dy", 50, 16, 24);
    p.line([32, 31], [68, 30]);
    p.text("dx", 50, 45, 24);
  },
  "power-rule"(p) {
    p.text("x", 18, 34, 28);
    p.text("3", 31, 20, 17);
    p.arrow(41, 32, 56, 32);
    p.text("3x", 74, 34, 28);
    p.text("2", 93, 20, 17);
  },
  "product-rule"(p) {
    p.line([20, 8], [64, 8], [64, 46], [20, 46], [20, 8]);
    p.dashed([64, 8], [80, 8], [80, 46], [64, 46]);
    p.hatch(66, 10, 79, 45);
    p.text("u", 42, 55, 14);
    p.text("v", 11, 28, 14);
  },
  "chain-rule"(p) {
    p.ring(28, 30, 15);
    p.ring(50, 30, 15, -2.4, 2.4);
    p.ring(50, 30, 15, 2.75, 3.55);
    p.ring(72, 30, 15, -2.4, 2.4);
    p.ring(72, 30, 15, 2.75, 3.55);
  },
  composition(p) {
    p.line([14, 6], [86, 6], [86, 54], [14, 54], [14, 6]);
    p.line([46, 16], [76, 16], [76, 44], [46, 44], [46, 16]);
    p.text("f", 30, 31, 24);
    p.text("g", 61, 29, 22);
  },
  optimisation(p) {
    p.curve([6, 54], [24, 46], [38, 26], [50, 22], [62, 26], [76, 46], [94, 54]);
    p.line([50, 21], [50, 2]);
    p.line([50, 2], [66, 6], [50, 11]);
  },
  "related-rates"(p) {
    p.line([22, 4], [22, 55], [90, 55]);
    p.line([24, 10], [64, 54]);
    p.line([33, 6], [74, 54]);
    for (const t of [0.15, 0.36, 0.57, 0.78]) p.line([24 + 40 * t, 10 + 44 * t], [33 + 41 * t, 6 + 48 * t]);
    p.arrow(78, 45, 94, 45);
    p.arrow(12, 14, 12, 32);
  },
};

export function draw(id: string, p: Pen): void {
  if (DRAW[id]) return DRAW[id](p);
  p.line([14, 16], [86, 15]);
  p.line([14, 31], [80, 30]);
  p.line([14, 46], [58, 45]);
}
