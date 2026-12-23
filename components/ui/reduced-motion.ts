/** Whether to hold still: the system setting, or the student's own choice in Settings. No 3D code here, so any screen can use it cheaply. */
export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
}

export function watchMotion(change: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new MutationObserver(change);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  query.addEventListener("change", change);
  return () => {
    query.removeEventListener("change", change);
    observer.disconnect();
  };
}
