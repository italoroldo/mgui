import { useContext, useEffect, useMemo, useRef } from "react";
import { pickVariantDeterministic, type Variant } from "@mgui/core";
import { MGUIContext } from "./context";

export function useMGUI() {
  const ctx = useContext(MGUIContext);
  return ctx;
}

function resolveVariant<T>(
  runtime: ReturnType<typeof useMGUI>,
  key: string,
  fallback: T,
): { value: T; variantId?: string } {
  if (!runtime || !runtime.enabled) return { value: fallback };
  const assignment = runtime.assignments[key] as Variant<T> | undefined;
  if (!assignment || assignment.status !== "active") return { value: fallback };
  return { value: (assignment.content as T) ?? fallback, variantId: assignment.id };
}

export function useMorph<T>(key: string, fallback: T): T {
  const runtime = useMGUI();
  const { value, variantId } = useMemo(
    () => resolveVariant(runtime, key, fallback),
    [runtime, key, fallback],
  );

  const impressionSeen = useRef(false);
  useEffect(() => {
    if (!runtime || !runtime.enabled || !variantId) return;
    if (impressionSeen.current) return;
    impressionSeen.current = true;
    runtime.track({ type: "variant_impression", elementKey: key, variantId });
  }, [runtime, key, variantId]);

  return value;
}

export interface UseMorphActionResult<T> {
  value: T;
  variantId?: string;
  onInteract: (eventName?: string, extraProps?: Record<string, unknown>) => void;
}

export function useMorphAction<T>(
  key: string,
  fallback: T,
  options?: { conversionEvent?: string },
): UseMorphActionResult<T> {
  const runtime = useMGUI();
  const { value, variantId } = useMemo(
    () => resolveVariant(runtime, key, fallback),
    [runtime, key, fallback],
  );

  const impressionSeen = useRef(false);
  useEffect(() => {
    if (!runtime || !runtime.enabled) return;
    if (impressionSeen.current) return;
    impressionSeen.current = true;
    runtime.track({ type: "variant_impression", elementKey: key, variantId });
  }, [runtime, key, variantId]);

  const onInteract = useMemo(
    () =>
      (eventName?: string, extraProps?: Record<string, unknown>) => {
        if (!runtime || !runtime.enabled) return;
        runtime.track({ type: "cta_click", elementKey: key, variantId, props: extraProps });
        const conv = eventName ?? options?.conversionEvent;
        if (conv) {
          runtime.track({
            type: "conversion",
            elementKey: key,
            variantId,
            props: { conversionEvent: conv, ...(extraProps ?? {}) },
          });
        }
      },
    [runtime, key, variantId, options?.conversionEvent],
  );

  return { value, variantId, onInteract };
}

export function useMorphList<T>(key: string, fallbackOrder: T[]): T[] {
  const runtime = useMGUI();
  return useMemo(() => {
    if (!runtime || !runtime.enabled) return fallbackOrder;
    const assignment = runtime.assignments[key] as Variant<number[]> | undefined;
    if (!assignment || assignment.status !== "active") return fallbackOrder;
    const order = assignment.content;
    if (!Array.isArray(order)) return fallbackOrder;
    const seeded = pickVariantDeterministic(
      [{ id: assignment.id, banditWeight: 1 }],
      `${runtime.visitorId}|${key}`,
    );
    if (!seeded) return fallbackOrder;
    const result: T[] = [];
    for (const idx of order) {
      if (typeof idx === "number" && fallbackOrder[idx] !== undefined) {
        result.push(fallbackOrder[idx] as T);
      }
    }
    if (result.length !== fallbackOrder.length) return fallbackOrder;
    return result;
  }, [runtime, key, fallbackOrder]);
}
