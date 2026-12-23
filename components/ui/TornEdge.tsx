/** The rough edge of a big torn sheet, for the top or bottom of a full-width band of paper. */
const EDGE = (() => {
  // Fixed steps instead of random ones, so the server and the browser draw the same tear.
  let d = "M0 40L0 22";
  for (let i = 1; i <= 90; i++) {
    const y = 20 + 7 * Math.sin(i * 0.31) + 5 * Math.sin(i * 1.7) + 4 * Math.sin(i * 4.3);
    d += `L${i * 16} ${y.toFixed(1)}`;
  }
  return `${d}L1440 40Z`;
})();

export function TornEdge({ bottom = false }: { bottom?: boolean }) {
  return (
    <svg className={`absolute inset-x-0 h-7 w-full text-card ${bottom ? "top-full -mt-px rotate-180" : "bottom-full -mb-px"}`} viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden>
      <path d={EDGE} fill="currentColor" />
    </svg>
  );
}
