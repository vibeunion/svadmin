# SVAdmin Tier-1 Overview: Package Boundaries & Token Architecture

Load this Tier-1 overview first whenever planning a new Svelte 5 admin page, theme customization, or generative UI flow.

## 1. Four-Layer Package Architecture
- `@svadmin/core`: Pure TypeScript contracts (`DataProvider`, `AuthProvider`, `AccessControlProvider`, `ResourceDefinition`, IANA civil/instant date helpers, and `svadmin-block-registry/v1`).
- `@svadmin/ui` & `@svadmin/ui/pro`: Enterprise Svelte 5 component system (`1050` indexed components across `ai-workspace, data-display, data-table, form-input, generative-surface, overlay-feedback, pro-crud, shell-layout`), context-stacked `PopupPortal` (`ZIndexContext`), geometric hover `safeTriangle`, and 10-step perceptual OKLCH token engine.
- `@svadmin/surface` & `@svadmin/surface/svelte`: Policy-governed OpenUI Lang v1 runtime (`$var` cross-widget linkage, `OnSelect`, `@Each`, `@First`, `@Last`, `defineOpenUIFunction`, restricted Action slot allowlist, Markdown image URL beacon sanitizer, `@container svadmin-surface` responsive layout, and Artifact revision rollback).
- `@svadmin/ai-elements`: Multi-session persistent `<CopilotPanel>`, IME-safe `<CopilotInlineSlotComposer>`, custom STT `speechConfig`, structured tool cards, atomic RFC 6902 AG-UI `STATE_DELTA` patching, editable branching `Bubble`, `ArtifactWorkspace`, bidirectional `Sources activeKey`, and `adaptVendorChatStream`.
- `@svadmin/charts`: statistical and business charts plus `resolveProgressiveDataPalette` for progressive 20-color odd/even data series (`--color-data-1..20`).

## 2. Perceptual Token & Density System
- Light & dark palettes derive from a single seed color via OKLCH perceptual scales with optional WCAG 2.1 AA (`4.5:1`) / APCA (`Lc >= 60`) `autoClampContrast` protection.
- 5-tier surface elevation variables (`--svadmin-bg-1` .. `--svadmin-bg-5`), 4-tier neutral fills (`--svadmin-fill-1` .. `--svadmin-fill-4`), 4-tier text hierarchy (`--svadmin-text-1` .. `--svadmin-text-4`), and `--svadmin-*-rgb` channel triplets support local subtree overrides (`data-theme`, `data-color-scheme`, `data-svadmin-density`) mirrored automatically into portaled overlays.
- Compact B2B density uses formulaic spatial derivation (`sizeUnit = 4px`, `sizeStep = 2px` in `compact` vs `4px` in `default`), compressing control heights (`32px -> 28px -> 24px`) and table cell padding systematically.
