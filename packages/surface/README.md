# `@svadmin/surface`

Policy-validated declarative JSON (`surface/v1`) and streaming positional OpenUI Lang runtime for Svelte 5 admin dashboards: **119 Rich / 131 total zero-`<style>` widgets**, **181 prototype-safe zero-`eval` `@*` stdlib functions**, client-side `$param` cross-filtering, zero-`<style>` Svelte 5 codegen (`compileSurfaceToSvelte`), W3C Custom Element embedding (`<svadmin-openui-surface>`), and 8-platform IM/email compilers.

## Install & Tailwind CSS v4 Entry

```bash
bun add @svadmin/surface @svadmin/core @svadmin/ui @tanstack/svelte-query svelte typebox
```

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/surface/tailwind.css";
```

## Subpath Entrypoints

- `@svadmin/surface` — DOM-free `validateSurfaceSpec`, `createSurfaceParamController`, `parseSurfaceDslResilient`, `applySurfaceDslPatch`, and `SurfacePolicy` contracts.
- `@svadmin/surface/svelte` — `SurfaceRenderer`, `OpenUIDevtools`, `OpenUIStreamSelfHealPlayground`, `LiveOpenUISurfaceBridge`, `defaultSurfaceCatalog`, and `styledSurfaceCatalog`.
- `@svadmin/surface/openui` & `./eval` — `parseReactiveOpenUISurface`, `buildCompactSurfaceOpenUIMessages`, and `ALL_EXTENDED_STDLIB_FUNCTIONS` (181 zero-`eval` functions).
- `@svadmin/surface/rich`, `./business`, `./charts`, `./workflows`, `./interactive` — 119 Rich / 131 total widgets covering KPIs, Gateway/Mesh/Vector/WORM Retention, K8s/CDN/Lineage/FORCE RLS, Design/A11y/Bundle/Handoff, and DevOps operations.
- `@svadmin/surface/codegen` — `compileSurfaceToSvelte` (ejects validated specs into zero-`<style>` pure-Tailwind Svelte 5 `.svelte` components).
- `@svadmin/surface/channels` — Compilers for Slack Block Kit, Discord, Feishu/Lark, DingTalk, WeCom, Teams Adaptive Cards, Telegram, and Email HTML.
- `@svadmin/surface/web-component` — `registerOpenUISurfaceCustomElement` (`<svadmin-openui-surface>`).
- `@svadmin/surface/server` & `./server/sqlite` — Durable server-side surface revision storage.

License: MIT
