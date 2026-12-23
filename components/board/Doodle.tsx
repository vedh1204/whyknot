import type { ReactNode } from "react";
import type { Pen } from "./doodles";

/** The marker drawings as SVG, for paper that isn't on the 3D board. Same pen, same 100 by 60 sheet. */
export function Doodle({ draw, className = "", weight = 2.4 }: { draw: (p: Pen) => void; className?: string; weight?: number }) {
  const out: ReactNode[] = [];
  const put = (d: string, extra?: object) => out.push(<path key={out.length} d={d} {...extra} />);
  const at = ([x, y]: [number, number]) => `${x} ${y}`;
  const line = (points: [number, number][], extra?: object) => put(`M${points.map(at).join("L")}`, extra);
  draw({
    line: (...points) => line(points),
    dashed: (...points) => line(points, { strokeDasharray: "4 5" }),
    curve: (...points) => {
      let d = `M${at(points[0])}`;
      for (let i = 1; i < points.length - 1; i++) {
        const [a, b] = [points[i], points[i + 1]];
        const end: [number, number] = i === points.length - 2 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        d += `Q${at(a)} ${at(end)}`;
      }
      put(d);
    },
    ring: (x, y, r, from = 0, to = Math.PI * 2) => {
      const spot = (t: number): [number, number] => [+(x + Math.cos(t) * r).toFixed(2), +(y + Math.sin(t) * r).toFixed(2)];
      // Drawn as two halves, because an arc can't end where it starts.
      put(`M${at(spot(from))}A${r} ${r} 0 0 1 ${at(spot((from + to) / 2))}A${r} ${r} 0 0 1 ${at(spot(to))}`);
    },
    dot: (x, y, r = 3) => out.push(<circle key={out.length} cx={x} cy={y} r={r} fill="currentColor" stroke="none" />),
    arrow: (x0, y0, x1, y1) => {
      const a = Math.atan2(y1 - y0, x1 - x0);
      line([[x0, y0], [x1, y1]]);
      const barb = (s: number): [number, number] => [+(x1 - Math.cos(a + s) * 7).toFixed(2), +(y1 - Math.sin(a + s) * 7).toFixed(2)];
      line([barb(-0.55), [x1, y1], barb(0.55)]);
    },
    hatch: (x0, y0, x1, y1) => {
      for (let y = y0 + 6; y < y1; y += 8) line([[x0, y], [x1, y - 5]]);
    },
    text: (words, x, y, size) => out.push(<text key={out.length} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central" fill="currentColor" stroke="none" className="font-hand font-semibold">{words}</text>),
  });
  return (
    <svg viewBox="0 0 100 60" className={className} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {out}
    </svg>
  );
}
