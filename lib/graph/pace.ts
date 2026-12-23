/**
 * Picks how many pixels to draw for this device. If frames are slow it draws fewer, but only keeps that if it
 * made a difference: a screen that simply refreshes 30 times a second gets its full quality back.
 */
export function createPace(full: number, sample = 45, slowMs = 24, least = 0.75) {
  let sharpness = full;
  let settled = false;
  let total = 0, frames = 0;
  let trial: { from: number; ms: number } | null = null;
  return {
    get sharpness() {
      return sharpness;
    },
    /** Call once per frame with how long it took. Returns true when the sharpness has changed. */
    frame(ms: number): boolean {
      if (settled || ms > 200) return false;
      total += ms;
      if (++frames < sample) return false;
      const average = total / frames;
      total = frames = 0;
      if (trial && average > trial.ms * 0.88) {
        sharpness = trial.from;
        settled = true;
        return true;
      }
      trial = null;
      if (average <= slowMs || sharpness <= least) return false;
      trial = { from: sharpness, ms: average };
      sharpness = Math.max(least, sharpness * 0.75);
      return true;
    },
  };
}
