"use client";

import { useCallback, useState } from "react";

/**
 * Saves progress in the background without blocking the student, but never silently: if a save fails,
 * `retry` is set and <SaveNotice> shows it with a button to try again.
 */
export function useSave() {
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const save = useCallback(function run(task: () => Promise<unknown>) {
    task().then(
      () => setRetry(null),
      (e) => {
        console.warn("Progress didn't save", e);
        setRetry(() => () => run(task));
      },
    );
  }, []);
  return { save, retry };
}

export function SaveNotice({ retry }: { retry: (() => void) | null }) {
  if (!retry) return null;
  return (
    <p role="alert" className="alert fixed inset-x-3 bottom-24 z-40 flex flex-wrap items-center gap-x-3 gap-y-1 shadow-[0_12px_24px_#12305f80] lg:bottom-6 lg:left-auto lg:right-6 lg:max-w-md">
      Your progress didn&apos;t save. What you see here is still right.
      <button type="button" className="underline underline-offset-4 min-h-11" onClick={retry}>Try saving again</button>
    </p>
  );
}
