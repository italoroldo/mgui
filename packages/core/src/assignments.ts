import type { Assignments, MGUIConfig } from "./types";

const PRELOAD_TIMEOUT_MS = 150;

function readWindowPreload(): Assignments | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { __MGUI_ASSIGNMENTS__?: Assignments };
  return w.__MGUI_ASSIGNMENTS__ ?? null;
}

export async function loadAssignments(cfg: MGUIConfig): Promise<Assignments> {
  const preload = readWindowPreload();
  if (preload) return preload;
  if (!cfg.endpoint) return {};

  const url = `${cfg.endpoint.replace(/\/$/, "")}/v1/assignments?site=${encodeURIComponent(
    cfg.siteId,
  )}`;

  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), PRELOAD_TIMEOUT_MS);
    const res = await fetch(url, { signal: ctrl.signal, credentials: "omit" });
    clearTimeout(to);
    if (!res.ok) return {};
    const json = (await res.json()) as { assignments?: Assignments };
    return json.assignments ?? {};
  } catch {
    return {};
  }
}
