import type { MGUIEvent } from "./types";

type Gtag = (...args: unknown[]) => void;

function getGtag(): Gtag | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { gtag?: Gtag; dataLayer?: unknown[] };
  if (typeof w.gtag === "function") return w.gtag;
  if (Array.isArray(w.dataLayer)) {
    return ((...args: unknown[]) => {
      w.dataLayer!.push(args);
    }) as unknown as Gtag;
  }
  return undefined;
}

export function mirrorToGA4(event: MGUIEvent): void {
  const gtag = getGtag();
  if (!gtag) return;
  gtag("event", `mgui_${event.type}`, {
    mgui_element_id: event.elementKey,
    mgui_variant_id: event.variantId,
    mgui_section: event.sectionId,
    mgui_value: event.value,
    mgui_strata_device: event.strata.device,
    mgui_strata_source: event.strata.source,
    mgui_strata_visit: event.strata.visit,
    ...(event.props ?? {}),
  });
}
