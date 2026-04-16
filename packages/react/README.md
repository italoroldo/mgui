# @mgui/react

React adapter for [MGUI](https://github.com/italoroldo/mgui) — Morphing Generative UI.

## Install

```bash
pnpm add @mgui/react
```

Peer dep: `react@^17 || ^18 || ^19`.

## Usage

### 1. Define your config

```ts
// src/mgui.config.ts
import { defineMGUIConfig } from "@mgui/react";

export const mguiConfig = defineMGUIConfig({
  siteId: "my-site",
  endpoint: import.meta.env.VITE_MGUI_ENDPOINT, // optional
  elements: {
    "hero.headline": {
      key: "hero.headline",
      type: "text",
      constraints: { maxLength: 90 },
      fallback: "Default headline",
    },
  },
});
```

### 2. Wrap your app

```tsx
import { MGUIProvider } from "@mgui/react";
import { mguiConfig } from "./mgui.config";

export default function App({ children }) {
  return <MGUIProvider config={mguiConfig}>{children}</MGUIProvider>;
}
```

### 3. Morph elements

```tsx
import { useMorph, useMorphAction, useMorphList, Morph } from "@mgui/react";

// Text / string props
const headline = useMorph("hero.headline", "Default headline");

// CTA buttons with auto-tracked clicks + conversions
const cta = useMorphAction("hero.cta.label", "Get started", {
  conversionEvent: "signup",
});
<button onClick={() => { cta.onInteract(); navigate("/signup"); }}>
  {cta.value}
</button>

// List reordering (e.g. FAQ priority)
const ordered = useMorphList("faq.order", faqs);

// Children wrapper (accepts any ReactNode fallback)
<Morph id="promo.banner" fallback={<span>🎉 Launch sale</span>} />
```

## What's tracked automatically

- `section_view` — via IntersectionObserver on `useSectionTracker` refs
- `section_dwell` — time in viewport
- `scroll_depth` — 25/50/75/100 buckets
- `exit_intent` — desktop top-edge mouseleave
- `session_end` — time-on-page on pagehide
- `cta_click` — when `onInteract()` is called
- `conversion` — when a `conversionEvent` is configured
- `variant_impression` — once per morphable element per session

All events also mirror to GA4 / GTM (`gtag` or `dataLayer`) with `mgui_*` dimensions.

## Kill switch

- `?mgui=off` — per session
- `window.__MGUI_DISABLE__ = true` — global
- `navigator.doNotTrack === "1"` — honored
- Bot UAs / `navigator.webdriver` — always get fallbacks

## License

MIT
