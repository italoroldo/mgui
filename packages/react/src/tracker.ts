import type { MGUIRuntime } from "./context";

export function installGlobalTrackers(rt: MGUIRuntime): () => void {
  if (typeof window === "undefined") return () => {};
  if (!rt.enabled || rt.isBot) return () => {};

  const disposers: Array<() => void> = [];
  const startedAt = performance.now();

  // scroll depth (25/50/75/100)
  const hitBuckets = new Set<number>();
  const onScroll = () => {
    const doc = document.documentElement;
    const scrolled = (window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1);
    for (const b of [0.25, 0.5, 0.75, 1]) {
      if (scrolled >= b && !hitBuckets.has(b)) {
        hitBuckets.add(b);
        rt.track({ type: "scroll_depth", value: Math.round(b * 100) });
      }
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  disposers.push(() => window.removeEventListener("scroll", onScroll));

  // exit intent (desktop)
  const onMouseOut = (e: MouseEvent) => {
    if (rt.strata.device !== "desktop") return;
    if (e.clientY <= 0 && !e.relatedTarget) {
      rt.track({ type: "exit_intent" });
    }
  };
  document.addEventListener("mouseout", onMouseOut);
  disposers.push(() => document.removeEventListener("mouseout", onMouseOut));

  // session_end on pagehide
  const onHide = () => {
    const elapsed = Math.round(performance.now() - startedAt);
    rt.track({ type: "session_end", value: elapsed });
  };
  window.addEventListener("pagehide", onHide);
  disposers.push(() => window.removeEventListener("pagehide", onHide));

  return () => {
    for (const d of disposers) d();
  };
}

export function trackSection(
  rt: MGUIRuntime,
  sectionId: string,
  node: Element,
): () => void {
  if (!rt.enabled || rt.isBot) return () => {};
  if (typeof IntersectionObserver === "undefined") return () => {};

  let viewed = false;
  let enteredAt = 0;
  let dwellSum = 0;

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.5 && !viewed) {
          viewed = true;
          enteredAt = performance.now();
          rt.track({ type: "section_view", sectionId });
        } else if (entry.intersectionRatio < 0.1 && enteredAt > 0) {
          dwellSum += performance.now() - enteredAt;
          enteredAt = 0;
        } else if (entry.intersectionRatio >= 0.5 && enteredAt === 0 && viewed) {
          enteredAt = performance.now();
        }
      }
    },
    { threshold: [0, 0.1, 0.5, 1] },
  );
  io.observe(node);

  const onHide = () => {
    if (enteredAt > 0) {
      dwellSum += performance.now() - enteredAt;
      enteredAt = 0;
    }
    if (dwellSum > 0) {
      rt.track({ type: "section_dwell", sectionId, value: Math.round(dwellSum) });
      dwellSum = 0;
    }
  };
  window.addEventListener("pagehide", onHide);

  return () => {
    onHide();
    io.disconnect();
    window.removeEventListener("pagehide", onHide);
  };
}
