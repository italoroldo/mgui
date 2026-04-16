import { useEffect, useRef } from "react";
import { useMGUI } from "./hooks";
import { trackSection } from "./tracker";

export function useSectionTracker<T extends Element>(sectionId: string) {
  const rt = useMGUI();
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (!rt || !rt.enabled || !ref.current) return;
    const dispose = trackSection(rt, sectionId, ref.current);
    return dispose;
  }, [rt, sectionId]);

  return ref;
}
