import type { Strata } from "./types";

const BOT_UA = /bot|crawler|spider|crawling|slurp|googlebot|bingbot|yandex|duckduckbot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|developers\.google\.com\/\+\/web\/snippet|lighthouse|chrome-lighthouse|headlesschrome/i;

export function isBot(): boolean {
  if (typeof navigator === "undefined") return true;
  if ((navigator as unknown as { webdriver?: boolean }).webdriver) return true;
  return BOT_UA.test(navigator.userAgent || "");
}

export function isDisabled(): boolean {
  if (typeof window === "undefined") return true;
  const w = window as unknown as { __MGUI_DISABLE__?: boolean };
  if (w.__MGUI_DISABLE__) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mgui") === "off") return true;
  } catch {
    // ignore
  }
  if (
    typeof navigator !== "undefined" &&
    (navigator as unknown as { doNotTrack?: string }).doNotTrack === "1"
  ) {
    return true;
  }
  return false;
}

function hash32(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickVariantDeterministic<T extends { id: string; banditWeight?: number }>(
  variants: T[],
  seed: string,
): T | undefined {
  if (!variants.length) return undefined;
  const weights = variants.map((v) => Math.max(v.banditWeight ?? 1, 0));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    const fallback = variants[hash32(seed) % variants.length];
    return fallback;
  }
  const r = (hash32(seed) / 0xffffffff) * total;
  let acc = 0;
  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i];
    const weight = weights[i];
    if (variant === undefined || weight === undefined) continue;
    acc += weight;
    if (r <= acc) return variant;
  }
  return variants[variants.length - 1];
}

export function detectStrata(): Strata {
  if (typeof window === "undefined") {
    return { device: "desktop", source: "direct", visit: "new" };
  }
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
  const device: Strata["device"] = mobile ? "mobile" : "desktop";

  let source: Strata["source"] = "direct";
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get("utm_source") || "").toLowerCase();
    if (utmSource.includes("google") || utmSource.includes("adwords")) source = "google";
    else if (
      utmSource.includes("facebook") ||
      utmSource.includes("instagram") ||
      utmSource.includes("linkedin") ||
      utmSource.includes("twitter") ||
      utmSource.includes("tiktok")
    ) {
      source = "social";
    } else if (utmSource) {
      source = "referral";
    } else if (document.referrer) {
      const r = document.referrer.toLowerCase();
      if (r.includes("google.")) source = "google";
      else if (
        r.includes("facebook.") ||
        r.includes("instagram.") ||
        r.includes("linkedin.") ||
        r.includes("twitter.") ||
        r.includes("tiktok.") ||
        r.includes("t.co")
      ) {
        source = "social";
      } else source = "referral";
    }
  } catch {
    // ignore
  }

  let visit: Strata["visit"] = "new";
  try {
    if (localStorage.getItem("mgui.returning") === "1") visit = "returning";
    else localStorage.setItem("mgui.returning", "1");
  } catch {
    // ignore
  }

  return { device, source, visit };
}

export function genId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return random.replace(/-/g, "").slice(0, 24);
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = localStorage.getItem("mgui.vid");
    if (existing) return existing;
    const fresh = genId();
    localStorage.setItem("mgui.vid", fresh);
    return fresh;
  } catch {
    return genId();
  }
}

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = sessionStorage.getItem("mgui.sid");
    if (existing) return existing;
    const fresh = genId();
    sessionStorage.setItem("mgui.sid", fresh);
    return fresh;
  } catch {
    return genId();
  }
}

export function strataHash(strata: Strata): string {
  return `${strata.device}|${strata.source}|${strata.visit}`;
}
