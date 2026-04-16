import { mirrorToGA4 } from "./ga4";
import type { MGUIEvent } from "./types";

interface BufferOptions {
  endpoint?: string;
  flushIntervalMs?: number;
  maxBatch?: number;
  debug?: boolean;
}

export class EventBuffer {
  private queue: MGUIEvent[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private unloadBound: (() => void) | null = null;

  constructor(private opts: BufferOptions = {}) {}

  start() {
    if (typeof window === "undefined") return;
    const interval = this.opts.flushIntervalMs ?? 4000;
    this.timer = setInterval(() => this.flush(), interval);
    this.unloadBound = () => this.flush(true);
    window.addEventListener("pagehide", this.unloadBound);
    window.addEventListener("beforeunload", this.unloadBound);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.unloadBound) {
      window.removeEventListener("pagehide", this.unloadBound);
      window.removeEventListener("beforeunload", this.unloadBound);
      this.unloadBound = null;
    }
  }

  push(event: MGUIEvent) {
    mirrorToGA4(event);
    if (this.opts.debug) {
      console.debug("[mgui]", event.type, event);
    }
    this.queue.push(event);
    if (this.queue.length >= (this.opts.maxBatch ?? 20)) this.flush();
  }

  private flush(isUnload = false) {
    if (!this.queue.length) return;
    const batch = this.queue.splice(0, this.queue.length);
    const endpoint = this.opts.endpoint;
    if (!endpoint) return;
    try {
      const body = JSON.stringify({ events: batch });
      if (isUnload && "sendBeacon" in navigator) {
        navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
        return;
      }
      void fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {
        // swallow network errors; events are best-effort
      });
    } catch {
      // ignore
    }
  }
}
