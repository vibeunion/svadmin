---
title: Ecosystem coverage
description: external UI kits recommended libraries mapped to svadmin and the Svelte ecosystem
---

external UI kits publishes a [recommended library list](https://ant.design)
for the React ecosystem. This page maps every category to a svadmin package,
a Svelte-ecosystem alternative, or an explicit gap. A category is only marked
covered when the capability ships first-party or is provided by the framework
runtime itself.

Status legend: ✅ first-party · 🔶 partial or framework-provided · 🧩 delegated to a Svelte ecosystem package · ❌ first-party gap · ➖ not a fit for admin software.

| Category | external UI kits pick | svadmin surface | Svelte ecosystem | Status |
| --- | --- | --- | --- | --- |
| Charts | chart libraries | `@svadmin/charts` (`BoxPlotChart`, `SunburstChart`, `GraphChart`, `TreemapChart`, `SankeyChart`) + `BarChart`, `LineChart`, `PieChart`, `AreaChart`, `ScatterChart`, `RadarChart`, `GaugeChart`, `FunnelChart`, `HeatmapChart`, `WaterfallChart`, `RoseChart` | LayerChart | ✅ basic and advanced statistical charts |
| Flow diagrams | reactflow | `@svadmin/flow` (xyflow/svelte) | @xyflow/svelte | ✅ |
| Hooks library | ahooks | `@svadmin/core` data/auth hooks + `@svadmin/ui` runes hooks: `useMediaQuery`, `useDeviceDetect`, `useClipboard`, `useLocalStorage`, `useDebouncedValue`, `useInterval`, `useEventListener`, `useOnClickOutside`, `useWindowSize` | runed | ✅ |
| Forms | ProForm / Formily / react-hook-form / Formik | `AutoForm`, `JsonSchemaForm`, `StepForm`, `useModal` / `useDrawer` + `AutoForm`, field components | sveltekit-superforms | ✅ |
| Routing | react-router | `useParsed`, `NavigateToResource`, core router, SvelteKit adapter | SvelteKit | ✅ |
| Layout / dock | react-grid-layout, react-grid-system, rc-dock | `DraggableGrid`, `ResizableGrid`, `SplitPaneLayout`, `WorkspaceSplitPane`, `MultiTabKeepAlive`, `@svadmin/dock` | paneforge, dockview, svelte-grid | ✅ resizable split and dockable workspaces |
| Drag & drop | dnd-kit | `DraggableRowTable`, `DraggableHeader`, `DraggableGrid`, `KanbanBoard` | svelte-dnd-action | ✅ |
| Code editor | CodeMirror, Monaco | `CodeEditor` opt-in adapter (`@svadmin/ui/code-editor`) over `svelte-codemirror-editor` | svelte-codemirror-editor, svelte-monaco | ✅ |
| Rich text | react-quill | `@svadmin/editor` (Tiptap) | svelte-tiptap | ✅ |
| JSON editor | vanilla-jsoneditor | `JsonEditor` opt-in adapter (`@svadmin/ui/json-editor`) over `svelte-jsoneditor`; `JsonSchemaForm` for schema-driven forms | svelte-jsoneditor | ✅ |
| JSON viewer | react-json-view | `JsonField`, `CodeField` | — | ✅ |
| Color picker | react-colorful, react-color | `ColorPicker`, editor `ColorPicker` | — | ✅ |
| Responsive | react-responsive | `useMediaQuery`, `useDeviceDetect` | runed | ✅ |
| Clipboard | react-copy-to-clipboard | `CopyField`, ai-elements `CopyButton` | — | ✅ |
| Document meta | react-helmet-async | SvelteKit `<svelte:head>` | SvelteKit | 🔶 framework-provided |
| Icons | react-icons / fontawesome | `@lucide/svelte` + built-in enterprise admin business icons (`IconAudit`, `IconWorkflow`, `IconSeal`, `IconTenant`, `IconMonitor`, etc.) | lucide-svelte, phosphor-svelte | ✅ |
| Role simulation | — | `RoleSwitcher` developer role simulation component | — | ✅ |
| Realtime monitor | — | `RealtimeMonitorView` live stream & cluster metrics dashboard | — | ✅ |
| QR code | qrcode.react | `QRCode` opt-in adapter (`@svadmin/ui/qr-code`) over `qrcode` | svelte-qrcode, qrcode | ✅ |
| Top progress bar | nprogress | `TopProgressBar` | — | ✅ |
| i18n | FormatJS / react-i18next | `@svadmin/core` i18n, `useTranslation` | svelte-i18n, inlang | ✅ |
| Code highlighting | react-syntax-highlighter | ai-elements `CodeBlock` (Shiki), editor lowlight | shiki | ✅ |
| Markdown | react-markdown | ai-elements `Response` (marked/rehype) | mdsvex | ✅ |
| Infinite scroll | @rc-component/virtual-list, react-infinite-scroll-component | `InfiniteList`, `VirtualTable`, `scroll-area` primitive | @tanstack/svelte-virtual, virtua | ✅ |
| Maps | google-map-react, react-amap | — | @sveltejs/amp, leaflet | ➖ |
| Video player | react-player, video-react, video.js | `MediaPlayer` (native video/audio, optional HLS), `VideoPlayer` (optional vidstack controls and tracks) | hls.js, vidstack | ✅ native + HLS; DASH/DRM delegated |
| Context menu | react-contexify | `context-menu` primitive | bits-ui | ✅ |
| Emoji | emoji-picker-react, emoji-mart | — | emoji-mart (framework-agnostic) | ➖ |
| Split panes | react-split-pane, react-resizable-panels | `SplitPaneLayout`, `WorkspaceSplitPane` | paneforge | ✅ |
| Image cropping | image crop utilities | `ImageCropper`, `MediaLibraryModal` | — | ✅ |
| Keyword highlight | react-highlight-words | `HighlightText` | — | ✅ |
| Text carousel | react-text-loop, react-fast-marquee | `Marquee` | — | ✅ |
| Animation | motion, Ant Motion, react-spring | Svelte transitions + `tweened` / `spring` | Svelte runtime, motion-svelte | 🔶 framework-provided |
| Footer | rc-footer | `AppFooter` | — | ✅ |
| Number / currency | react-number-format, react-currency-input-field | `NumberInput`, `NumericInput`, `MoneyInput`, `CurrencyField`, `PercentInput` | — | ✅ |
| Device detection | react-device-detect | `useDeviceDetect` | — | ✅ |
| App framework | umi, remix, refine | svadmin itself, `@svadmin/refine-adapter` | SvelteKit | ✅ |
| Phone input | react-phone-number-input | `PhoneField` (display), `PhoneInput` (input) | svelte-tel-input | ✅ |
| AI chat | external AI workspace patterns | `@svadmin/ai-elements` | — | ✅ |
| CLI | admin CLIs | `create-svadmin`, `agmesh` | — | ✅ |
| PDF | react-pdf, @react-pdf/renderer | `PdfDocumentViewer` | EmbedPDF (`@embedpdf/svelte-pdf-viewer`), native iframe fallback | ✅ default EmbedPDF when `fileUrl` is set |
| SaaS pricing & quota | stripe-pricing-table, pro billing | `PricingCard`, `QuotaProgressBar`, `PricingTable`, `UsageCard` | — | ✅ |
| Security & Safe-delete | — | `SafeDeleteConfirm` (`DoubleCheckModal`), `SliderCaptcha` | — | ✅ high-risk destructive confirmation & canvas jigsaw captcha |
| Realtime providers | ably, pusher, WebSocket, SSE | `@svadmin/sse` native HTTP/2 streaming live provider, `@svadmin/ably`, `@svadmin/pusher`, WebSocket | — | ✅ |
| Identity providers | clerk, auth0, kinde, supabase-auth | `@svadmin/clerk`, `@svadmin/auth0`, `@svadmin/kinde`, `@svadmin/sso`, `@svadmin/refine-adapter/firebase`, `@svadmin/supabase` | — | ✅ |
| OLAP / Analytics | clickhouse, duckdb | `@svadmin/clickhouse` analytical column-oriented data provider | — | ✅ |
| Search engines | meilisearch, elasticsearch, typesense | `@svadmin/typesense` typo-tolerant in-memory search provider, `@svadmin/meilisearch` instant & faceted search data provider, `@svadmin/elasticsearch` | — | ✅ |
| Vector databases | qdrant, pinecone, milvus | `@svadmin/qdrant` vector similarity search & payload store data provider | — | ✅ |
| Standard API protocols | json:api, odata | `@svadmin/jsonapi` JSON:API 1.0 specification data provider | — | ✅ |
| Database REST gateways | postgrest, hasura | `@svadmin/postgrest` PostgREST specification data provider, `@svadmin/refine-adapter/hasura` | — | ✅ |
| Fine-grained authorization | openfga, casbin, cerbos, permit.io | `@svadmin/openfga`, `@svadmin/casbin`, `@svadmin/cerbos` policy adapters | — | ✅ |
| Gestures | use-gesture | `useSwipe` (pointer-based) | svelte-gestures | ✅ simple swipes; complex gestures via svelte-gestures |

## Reading the table

- **✅ first-party** means the capability ships inside a `@svadmin/*` package
  with the same tenant, permission, and accessibility contracts as the rest of
  the framework.
- **🔶 partial or framework-provided** means svadmin covers the common admin
  case, while an advanced or specialized variant belongs in the Svelte
  ecosystem. The table names the package to reach for.
- **🧩 delegated** means the capability is deliberately provided by a Svelte
  ecosystem package. svadmin keeps the integration seam (tenant, permission,
  redaction) and does not re-export or vendor the dependency.
- **❌ first-party gap** means there is no component and no delegated package
  yet. This list is empty for the catalog above.
- **➖ not a fit** means the category is outside the admin framework's
  product boundary. It is documented so the decision is explicit, not an
  oversight.

## Delegated to the Svelte ecosystem

These categories are intentionally **not** implemented first-party. They are
specialized, dependency-heavy, or outside the admin product boundary, so the
project points at a maintained Svelte package instead of shipping a wrapper.
Treat the package name as the integration seam; keep tenant, permission, and
redaction decisions in svadmin code.

| Need | Svelte package | Notes |
| --- | --- | --- |
| Statistical charts | `layerchart` | Use `@svadmin/charts` for treemap/sankey; keep built-in SVG charts for basics |
| Dockable panels | `paneforge`, `dockview` | Use `@svadmin/dock` for split panes and full docking |
| Virtual lists | `@tanstack/svelte-virtual`, `virtua` | `InfiniteList` and `VirtualTable` cover first-party needs |
| Streaming video | `hls.js`, `vidstack` | `MediaPlayer` handles HLS; `VideoPlayer` adds vidstack controls, tracks and quality surfaces |
| Complex gestures | `svelte-gestures` | Simple swipe/pinch can stay on pointer events |
| Emoji picker | `emoji-mart` + `@emoji-mart/data` | Optional; kept out of the default surface |
| Maps | `leaflet` + `svelte-leafletjs` | Only if the product needs geo views |

Install example:

```bash
bun add layerchart
```

```svelte
<script lang="ts">
  import { Chart, Svg, Axis, Bars } from 'layerchart';
</script>
```

Do not vendor these packages into `@svadmin/ui`. Keeping them external
preserves the framework's dependency boundary and lets applications pin their
own versions. Where a thin adapter exists instead — `@svadmin/ui/code-editor`
and `@svadmin/ui/qr-code` — see [Ecosystem adapters](/components/ecosystem-adapters/).

## Deciding where a new capability lives

Add a first-party component to `@svadmin/ui` only when the capability is core
to admin work, dependency-light, and needs to share svadmin's tenant,
permission, and accessibility contracts. Such a component must:

1. use semantic design tokens instead of hardcoded colors;
2. be keyboard and screen-reader accessible;
3. keep network, permission, and persistence behind host-provided props;
4. ship colocated tests and an export from `@svadmin/ui`.

Otherwise delegate to the Svelte ecosystem package listed above and keep only
the integration seam in application code. Never vendor a delegated package into
`@svadmin/ui`.

The existing `HighlightText`, `Marquee`, `MediaPlayer`, `TopProgressBar`,
`PhoneInput`, `AppFooter`, `ResizableGrid`, `AreaChart`, `ScatterChart`,
`useMediaQuery` / `useDeviceDetect`, and the `useClipboard` / `useLocalStorage`
`/ `useWindowSize` / `useSwipe` browser hooks are examples of the first-party
path. `CodeEditor` (with `@svadmin/ui/code-editor/presets`), `JsonEditor`, and
`QRCode` are opt-in adapters over ecosystem packages, documented in
[Ecosystem adapters](/components/ecosystem-adapters/).

## V6 Architecture Unification & Web Standards (Tailwind v4 CSS-First, OKLCH Engine, Open UI 2026 & Surgical Canvas)

- **Monorepo-Wide Tailwind v4 CSS-First Entrypoints**: `@svadmin/ui/tailwind.css`, `@svadmin/ui-enterprise/tailwind.css`, `@svadmin/ai-elements/tailwind.css`, and `@svadmin/surface/tailwind.css` keep 100% of component styles inside `@layer components` with unified `cn()` conflict resolution, backed by automated `create-svadmin migrate` upgrades and `doctor` hard-gates.
- **Zero-Dependency OKLCH Perceptual Palette & WCAG Studio**: `@svadmin/core/color-algorithm` (`synthesizeAlgorithmicTheme`, `deriveTintedNeutralScale`, `exportAlgorithmicThemeTailwindV4Css`, `exportAlgorithmicThemeDtcgJson`) and `<ThemeStudio />` in `@svadmin/ui` derive 10-step brand & tinted neutral scales from a single seed color with automatic WCAG AA contrast remediation and W3C DTCG `.tokens.json` round-tripping.
- **100% Lossless Surface Codegen & `@widget:<id>` Surgical Collaboration**: `@svadmin/surface/codegen` losslessly compiles `resource-detail`, `activity-feed`, `svar-data-grid`, all 7 chart field mappings, `$params` `$derived` reactive queries, and `useCreate`/`useUpdate` DataProvider mutations; `<SurfaceRenderer inspectMode />`, `applySurfaceSurgicalPatch`, and `createSurfaceCheckpointTimeline` enable Point-and-Ask single-widget updates with instant checkpoint rollback.
- **W3C Open UI 2026, Virtual Grid Convergence & Form Governance**: Ships CSS Anchor `position-try-fallbacks`, `<NativeCustomizableSelect />` (`appearance: base-select` + `<selectedcontent>`), declarative Invoker Commands (`commandfor` / `command`), and `<Collapse nativeDetails />` (`<details name>` + `interpolate-size: allow-keywords`); `<AutoTable virtual="auto" />` transparently activates 2D virtualization at scale while `EditableTable` supports RFC-4180 quoted multiline Excel TSV auto-append paste and rectangular range copy; `<FormDirtyDiffModal />` and `revealAndFocusFirstInvalidField` provide pre-submit dirty field auditing and automatic cross-Tab/cross-Collapse error expansion and focus.
- **Global Topbar OKLCH Live Skinning, Workbench `@widget` ChatDialog Loop & Native `confirmDirtyDiff` Forms**: `ThemeSettingsDrawer` and `AppearanceSettings` wire `synthesizeActiveUiBrandTheme` directly into global persistence with live 10-step perceptual ramps, WCAG AA auto-remediation, density geometry CSS variables (`--svadmin-control-height`), and W3C DTCG `color.seed` import; `/workspace/generative` connects `<SurfaceRenderer inspectMode />` `@widget:<id>` picking directly to `ChatDialog` composer prefill (`autoSend: false`), Fail-Closed surgical streaming patches, inline Mini-Surface merge, and 1-click `cp-0` rollback; `AutoForm`, `ModalForm`, and `DrawerForm` natively accept `confirmDirtyDiff` for pre-submit field-level diffing and single-field revert.
