# MGUI — Morphing Generative UI

**Generative UI that rewrites itself to convert better.**

MGUI is an open-source SDK that turns any React page into a self-improving conversion surface. It ships a lightweight tracker, a type-safe `<Morph>` / `useMorph()` API, Thompson-sampling variant selection, and (soon) a backend that asks an LLM to propose new copy from aggregate performance — with SEO-safe fallbacks, human-in-the-loop approval, and a kill switch.

> ⚠️ **Alpha.** The client SDK is usable today (track-only + static variants). The LLM backend is under active development. Expect breaking changes until `v1.0`.

---

## Why MGUI

Traditional A/B testing requires copywriters + engineers + analysts to manually propose, ship, and evaluate variants. MGUI collapses that loop:

1. **Instrument once** — wrap morphable elements with `<Morph>` or `useMorph()`.
2. **Measure** — the built-in tracker captures section views, dwell time, scroll depth, CTA clicks, exit intent, and conversions, and mirrors them to GA4.
3. **Generate** — an LLM proposes copy/layout variants from aggregate performance data (with brand-voice guardrails and human approval).
4. **Optimize** — a Thompson-sampling bandit picks variants per visitor stratum (device / source / new-vs-returning), stickily, and retires losers once statistically beaten.

The fallback you pass to each `<Morph>` is what Googlebot (and any disabled / DNT visitor) sees — so SEO and CWV are untouched.

---

## Packages

| Package | Status | Description |
|---|---|---|
| [`@mgui/core`](./packages/core) | alpha | Framework-agnostic types, utilities, event buffer, REST client, bandit helpers |
| [`@mgui/react`](./packages/react) | alpha | React Provider, `<Morph>`, `useMorph()` / `useMorphAction()` / `useMorphList()`, trackers |
| `@mgui/next` | planned | Next.js App Router adapter — server-render variants via RSC + middleware |
| `@mgui/server` | planned | Self-host backend (Postgres + Hono) — assignments API, event rollup, LLM orchestrator, admin UI |

---

## Quick start (React + Vite / CRA / Next.js client)

```bash
pnpm add @mgui/react
# or npm i @mgui/react / yarn add @mgui/react
```

```tsx
// src/mgui.config.ts
import { defineMGUIConfig } from "@mgui/react";

export const mguiConfig = defineMGUIConfig({
  siteId: "your-site",
  endpoint: process.env.NEXT_PUBLIC_MGUI_ENDPOINT, // optional until you self-host the backend
  elements: {
    "hero.headline": {
      key: "hero.headline",
      type: "text",
      constraints: { maxLength: 90 },
      fallback: "Your default headline",
    },
    "hero.cta.label": {
      key: "hero.cta.label",
      type: "cta",
      constraints: { maxLength: 40 },
      fallback: "Get started",
    },
  },
});
```

```tsx
// src/App.tsx
import { MGUIProvider } from "@mgui/react";
import { mguiConfig } from "./mgui.config";

export default function App({ children }) {
  return <MGUIProvider config={mguiConfig}>{children}</MGUIProvider>;
}
```

```tsx
// src/Hero.tsx
import { useMorph, useMorphAction } from "@mgui/react";

export function Hero() {
  const headline = useMorph("hero.headline", "Your default headline");
  const cta = useMorphAction("hero.cta.label", "Get started", {
    conversionEvent: "signup",
  });

  return (
    <>
      <h1>{headline}</h1>
      <button onClick={() => { cta.onInteract(); router.push("/signup"); }}>
        {cta.value}
      </button>
    </>
  );
}
```

With no backend configured, every visitor sees the fallback — but the tracker fires to GA4 with `mgui_*` dimensions so you can baseline immediately.

---

## Core concepts

### Morphable elements

Every morphable piece of UI has a stable `key` and a `fallback`. The fallback is authoritative — it's what the source code says, what crawlers see, and what everyone gets when MGUI is disabled / absent / still loading.

### Variants

A variant is an alternative value for an element (`content`), plus status (`draft | pending_review | active | paused | archived`) and bandit state. Only `status: "active"` variants are ever served.

### Strata

Visitors are bucketed into strata (device / source / new-vs-returning → 16 combinations). Each stratum runs an independent bandit per element. This lets you optimize for "mobile Google Ads traffic" separately from "desktop direct returning visitors".

### Sticky assignment

Once a visitor is assigned a variant for an element, they keep it for 30 days (localStorage) — so UX stays consistent across pages and sessions, and attribution is clean.

### Kill switch

- `?mgui=off` in the URL → disables MGUI for that session.
- `window.__MGUI_DISABLE__ = true` → disables globally.
- `navigator.doNotTrack === "1"` → automatically respected.
- Bots (UA match + `webdriver`) → always see fallbacks.

---

## Architecture

```
BROWSER
  @mgui/react SDK
    ├── <MGUIProvider>   — variant cache, visitor ID, bandit client
    ├── <Morph> / useMorph() / useMorphAction() / useMorphList()
    ├── Tracker          — scroll, dwell, CTA click, exit intent, session
    └── EventBuffer      — batched sendBeacon
         │
         ▼
EDGE (planned)
  GET  /v1/assignments   — 60s edge-cached JSON of active variants + bandit weights
  POST /v1/events        — fire-and-forget enqueue
         │
         ▼
BACKEND (planned — @mgui/server)
  events → rollup → bandit_state (Beta-Bernoulli Thompson sampling)
  LLM orchestrator (cron) → Claude → pending_review variants
  Admin UI for approve / retire / rollback
```

The LLM is **never on the hot path** — variant generation is cron-driven from aggregate metrics, so page loads never wait on it.

---

## Roadmap

- [x] `@mgui/core` + `@mgui/react` — tracker, hooks, `<Morph>`, bandit client
- [ ] `@mgui/server` — Postgres schema, assignments endpoint, event rollup
- [ ] LLM orchestrator — Claude variant generation with brand-voice guardrails
- [ ] Admin UI — leaderboard, variant review queue, rollback
- [ ] `@mgui/next` — RSC + middleware integration for SSR-rendered variants
- [ ] `@mgui/vue`, `@mgui/svelte` adapters
- [ ] `mgui` CLI — scaffold, migrate, promote-champion

See the [milestones](https://github.com/italoroldo/mgui/milestones) for the current plan.

---

## Development

```bash
pnpm install
pnpm build        # build all packages
pnpm typecheck
```

Each package uses [`tsup`](https://tsup.egoist.dev) for dual ESM/CJS output with type declarations.

---

## License

[MIT](./LICENSE)
