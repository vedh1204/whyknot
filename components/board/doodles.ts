/**
 * Marker drawings, one per topic, on a 100 by 60 sheet. Each shows the idea itself, not an icon of it.
 * An AI-made topic borrows one from the words in its name; anything else gets a page of notes.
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
  cell(p) {
    p.ring(50, 30, 27);
    p.ring(56, 27, 9);
    p.dot(56, 27, 3);
    p.curve([32, 24], [36, 18], [40, 26], [36, 32]);
    p.dot(38, 42, 2.4);
    p.dot(62, 45, 2.4);
  },
  atom(p) {
    p.dot(50, 30, 5);
    p.curve([10, 30], [24, 12], [76, 12], [90, 30], [76, 48], [24, 48], [10, 30]);
    p.curve([30, 4], [56, 10], [80, 44], [70, 56], [44, 50], [20, 16], [30, 4]);
    p.dot(86, 22, 3.4);
    p.dot(25, 9, 3.4);
  },
  force(p) {
    p.line([8, 52], [92, 52]);
    p.line([24, 24], [52, 24], [52, 51], [24, 51], [24, 24]);
    p.arrow(56, 37, 86, 37);
    p.arrow(38, 20, 38, 4);
  },
  circuit(p) {
    p.line([44, 10], [14, 10], [14, 50], [30, 50], [34, 43], [41, 57], [48, 43], [55, 57], [62, 43], [66, 50], [86, 50], [86, 10], [54, 10]);
    p.line([44, 2], [44, 18]);
    p.line([54, 6], [54, 14]);
  },
  wave(p) {
    p.dashed([6, 30], [94, 30]);
    p.curve([6, 30], [16, 4], [28, 8], [38, 30], [48, 54], [60, 52], [70, 30], [80, 6], [94, 14]);
  },
  timeline(p) {
    p.arrow(6, 34, 94, 34);
    for (const x of [20, 44, 70]) p.dot(x, 34, 4);
    p.line([20, 26], [20, 10], [36, 10]);
    p.line([44, 42], [44, 54], [60, 54]);
    p.line([70, 26], [70, 10], [86, 10]);
  },
  tree(p) {
    p.ring(50, 9, 7);
    p.ring(28, 30, 7);
    p.ring(72, 30, 7);
    p.ring(14, 52, 6);
    p.ring(42, 52, 6);
    p.line([45, 14], [33, 25]);
    p.line([55, 14], [67, 25]);
    p.line([24, 36], [18, 46]);
    p.line([32, 36], [38, 46]);
  },
  triangle(p) {
    p.line([18, 52], [82, 52], [82, 8], [18, 52]);
    p.line([74, 52], [74, 44], [82, 44]);
    p.ring(18, 52, 16, -0.62, 0);
  },
  bars(p) {
    p.line([12, 4], [12, 54], [92, 54]);
    p.line([22, 54], [22, 34], [34, 34], [34, 54]);
    p.line([44, 54], [44, 14], [56, 14], [56, 54]);
    p.line([66, 54], [66, 24], [78, 24], [78, 54]);
    p.hatch(45, 16, 55, 54);
  },
  flask(p) {
    p.line([42, 4], [42, 22], [22, 54], [78, 54], [58, 22], [58, 4]);
    p.line([36, 4], [64, 4]);
    p.line([33, 38], [67, 38]);
    p.dot(44, 46, 2.6);
    p.dot(56, 48, 2);
    p.dot(52, 31, 2);
  },
  globe(p) {
    p.ring(50, 30, 26);
    p.curve([50, 4], [34, 16], [34, 44], [50, 56]);
    p.curve([50, 4], [66, 16], [66, 44], [50, 56]);
    p.line([25, 22], [75, 22]);
    p.line([25, 40], [75, 40]);
  },
  code(p) {
    p.line([36, 14], [18, 30], [36, 46]);
    p.line([64, 14], [82, 30], [64, 46]);
    p.line([56, 8], [44, 52]);
  },
  book(p) {
    p.line([50, 14], [50, 54]);
    p.curve([50, 14], [36, 4], [22, 6], [10, 10]);
    p.curve([50, 14], [64, 4], [78, 6], [90, 10]);
    p.line([10, 10], [10, 50]);
    p.line([90, 10], [90, 50]);
    p.curve([10, 50], [24, 45], [38, 45], [50, 54]);
    p.curve([90, 50], [76, 45], [62, 45], [50, 54]);
  },
  heart(p) {
    p.curve([50, 54], [20, 34], [12, 14], [28, 4], [44, 6], [50, 18]);
    p.curve([50, 54], [80, 34], [88, 14], [72, 4], [56, 6], [50, 18]);
    p.line([20, 30], [38, 30], [44, 20], [52, 42], [58, 30], [80, 30]);
  },
  "note-lines"(p) {
    p.line([14, 16], [86, 15]);
    p.line([14, 31], [80, 30]);
    p.line([14, 46], [58, 45]);
  },
  "note-points"(p) {
    for (const y of [12, 30, 48]) {
      p.dot(17, y, 3.4);
      p.line([30, y], [y === 30 ? 72 : 86, y - 1]);
    }
  },
  "note-box"(p) {
    p.line([16, 10], [84, 10], [84, 32], [16, 32], [16, 10]);
    p.line([26, 21], [70, 20]);
    p.line([16, 46], [72, 45]);
  },
  "note-steps"(p) {
    p.ring(18, 18, 9);
    p.arrow(31, 18, 40, 18);
    p.ring(53, 18, 9);
    p.arrow(66, 18, 74, 18);
    p.ring(87, 18, 9);
    p.line([12, 46], [80, 45]);
  },
};

/** Words in a topic's name, and the drawing they call for. The first match wins, so the exact ideas come before the broad ones. */
const WORDS: [RegExp, string][] = [
  [/\b(chain rule)\b/, "chain-rule"],
  [/\b(product rule)\b/, "product-rule"],
  [/\b(power rule|exponents?|indices)\b/, "power-rule"],
  [/\b(fractions?|ratios?|percent(ages?)?|proportions?)\b/, "fractions"],
  [/\b(tangents?)\b/, "tangent"],
  [/\b(derivatives?|differentiation)\b/, "derivative"],
  [/\b(limits?)\b/, "limits"],
  [/\b(slopes?|gradients?)\b/, "slope"],
  [/\b(rates? of change|velocity|speed)\b/, "rate-of-change"],
  [/\b(optimi[sz]ation|maximum|minimum|maxima|minima)\b/, "optimisation"],
  [/\b(trees?|graph theory|networks?|recursion|hierarch(y|ies))\b/, "tree"],
  [/\b(statistics?|probability|distributions?|averages?|mean|data|demand|supply|market)\b/, "bars"],
  [/\b(composite|composition)\b/, "composition"],
  [/\b(code|coding|program(s|ming)?|algorithms?|loops?|arrays?|variables? in|python|java|sorting)\b/, "code"],
  [/\b(cells?|bacteria|organelles?|mitosis|meiosis|membranes?|nucleus|dna|genes?|enzymes?)\b/, "cell"],
  [/\b(atoms?|atomic|electrons?|protons?|ions?|ionic|quantum|bonds?|bonding)\b/, "atom"],
  [/\b(forces?|newton'?s?|motion|momentum|friction|gravity|acceleration|work|energy)\b/, "force"],
  [/\b(circuits?|current|voltage|resistance|resistors?|electric(al|ity)?|ohm'?s?)\b/, "circuit"],
  [/\b(waves?|sound|light|frequency|sine|cosine|oscillations?)\b/, "wave"],
  [/\b(triangles?|angles?|pythagoras|pythagorean|trigonometry|geometry)\b/, "triangle"],
  [/\b(acids?|bases?|reactions?|solutions?|chemical|moles?|chemistry|stoichiometry)\b/, "flask"],
  [/\b(heart|blood|circulat(ion|ory)|respirat(ion|ory)|organs?)\b/, "heart"],
  [/\b(wars?|history|revolution|empire|century|treaty|causes?|era|dynasty)\b/, "timeline"],
  [/\b(climate|geography|continents?|earth|countries|globali[sz]ation|trade)\b/, "globe"],
  [/\b(poem|poetry|novel|essay|grammar|theme|character|metaphors?|literature|reading)\b/, "book"],
  [/\b(functions?)\b/, "functions"],
  [/\b(graphs?|plots?|coordinates?|axes)\b/, "graphs"],
  [/\b(algebra|algebraic|equations?|rearrang(e|ing)|expressions?|factoring)\b/, "algebra"],
];
const NOTES = ["note-lines", "note-points", "note-box", "note-steps"];

/** Which drawing a topic gets. The same topic always gets the same one. */
export function drawingFor(id: string, name: string): string {
  if (DRAW[id]) return id;
  const lower = name.toLowerCase();
  const found = WORDS.find(([words]) => words.test(lower));
  if (found) return found[1];
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return NOTES[h % NOTES.length];
}

export function draw(id: string, name: string, p: Pen): void {
  DRAW[drawingFor(id, name)](p);
}
