/** Small timing rules behind the interaction details (hold to confirm, sliding tabs, magnetic button). */

export type Hold = { start(): void; cancel(): void; readonly holding: boolean };

/** Runs `onDone` only after `start()` has been held for `ms` without `cancel()`. Repeated starts while holding are ignored. */
export function createHold(ms: number, onDone: () => void): Hold {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    start() {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        onDone();
      }, ms);
    },
    cancel() {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
    },
    get holding() {
      return timer !== null;
    },
  };
}

/** Transition times for a sliding indicator's two edges: the edge facing the move leads, the other catches up. */
export function glideTimings(from: number | null, to: number, lead = 200, lag = 340): { left: number; right: number } {
  if (from === null || from === to) return { left: 0, right: 0 };
  return to > from ? { left: lag, right: lead } : { left: lead, right: lag };
}
