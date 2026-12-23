import type { Point } from "./pinboard";

const GRAVITY = 1500; // px per second squared, with y pointing up
const JOINTS = 15;

/** A piece of string: tied at one end or at both, pulled down by its own weight. */
export class Rope {
  points: Point[];
  private was: Point[];
  private speed = Infinity;

  /** `toward`: for a loose end, where it starts out before it falls. */
  constructor(public from: Point, public to: Point | null, public length: number, toward?: Point) {
    const end = to ?? toward ?? { x: from.x, y: from.y - length };
    this.points = Array.from({ length: JOINTS }, (_, i) => {
      const t = i / (JOINTS - 1);
      return { x: from.x + (end.x - from.x) * t, y: from.y + (end.y - from.y) * t };
    });
    this.was = this.points.map((p) => ({ ...p }));
  }

  /** True once nothing visible is moving. */
  get still() {
    return this.speed < 2;
  }
  wake() {
    this.speed = Infinity;
  }
  /** A light push, such as a pointer brushing past. */
  push(x: number) {
    this.was.forEach((p, i) => (p.x -= x * Math.sin((Math.PI * i) / (JOINTS - 1))));
    this.wake();
  }

  step(dt: number): void {
    const { points, was } = this;
    const before = points.map((p) => ({ ...p }));
    const drag = Math.exp(-dt * 3.2);
    points.forEach((p, i) => {
      const v = { x: (p.x - was[i].x) * drag, y: (p.y - was[i].y) * drag };
      was[i] = { x: p.x, y: p.y };
      p.x += v.x;
      p.y += v.y - GRAVITY * dt * dt;
    });
    const rest = this.length / (JOINTS - 1);
    for (let k = 0; k < 28; k++) {
      Object.assign(points[0], this.from);
      if (this.to) Object.assign(points[JOINTS - 1], this.to);
      for (let i = 1; i < JOINTS; i++) {
        const [a, b] = [points[i - 1], points[i]];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const pull = ((d - rest) / d) * 0.5;
        a.x += dx * pull;
        a.y += dy * pull;
        b.x -= dx * pull;
        b.y -= dy * pull;
      }
    }
    Object.assign(points[0], this.from);
    if (this.to) Object.assign(points[JOINTS - 1], this.to);
    this.speed = Math.max(...points.map((p, i) => Math.hypot(p.x - before[i].x, p.y - before[i].y))) / dt;
  }

  /** Takes the shape of `path`, keeping its own ends. */
  shape(path: Point[]): void {
    const run = [0];
    for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    this.points.forEach((p, k) => {
      const want = (run[run.length - 1] * k) / (JOINTS - 1);
      const i = Math.max(1, run.findIndex((r) => r >= want));
      const t = (want - run[i - 1]) / (run[i] - run[i - 1] || 1);
      p.x = path[i - 1].x + (path[i].x - path[i - 1].x) * t;
      p.y = path[i - 1].y + (path[i].y - path[i - 1].y) * t;
    });
    this.was = this.points.map((p) => ({ ...p }));
    this.wake();
  }
}

/** Ties two loose pieces together. The new string starts where they hang, then pulls itself up between the two pins. */
export function mend(a: Rope, b: Rope, length: number): Rope {
  const whole = new Rope(a.from, b.from, length);
  whole.shape([...a.points, ...[...b.points].reverse()]);
  return whole;
}
