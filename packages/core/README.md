# @mgui/core

Framework-agnostic core for [MGUI](https://github.com/italoroldo/mgui) — types, bandit helpers, event schemas, REST client, and GA4 bridge.

> You usually don't install this directly. Install a framework adapter like [`@mgui/react`](../react) instead.

## Install

```bash
pnpm add @mgui/core
```

## Exports

- `defineMGUIConfig(cfg)` — type-safe config helper
- `EventBuffer` — batched event queue with `sendBeacon` + fetch fallback
- `loadAssignments(cfg)` — fetch assignments from the MGUI backend (or read preload)
- `mirrorToGA4(event)` — forward events to GA4 with `mgui_*` dimensions
- `pickVariantDeterministic(variants, seed)` — weighted deterministic pick
- `detectStrata()` — classify visitor into `device | source | visit` bucket
- `isBot()`, `isDisabled()` — consent + crawler gates
- `getOrCreateVisitorId()`, `getOrCreateSessionId()`
- All TypeScript types: `MGUIConfig`, `Variant`, `Assignments`, `MGUIEvent`, `Strata`, etc.

## License

MIT
