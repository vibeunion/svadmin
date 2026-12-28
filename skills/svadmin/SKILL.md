---
name: svadmin
description: Build, customize, and debug enterprise Svelte 5 admin applications, ProTable/ProForm workflows, streaming OpenUI v1 generative surfaces, and multi-session AI Copilots with SVAdmin.
---

# SVAdmin Coding-Agent Skill (Tiered Reference Pack)

Use this skill whenever writing or modifying Svelte 5 pages, resources, data tables, forms, themes, or generative OpenUI / Copilot workflows built on `@svadmin/*`.

## Progressive Context Loading Order
1. **Tier-1 Architecture & Tokens**: Read `overview/architecture-and-tokens.md` first for package boundaries, 5-tier elevation variables, WCAG/APCA contrast guards, and formulaic `compact` density.
2. **Tier-2 Enterprise Recipes & Migration Diffs**: Read `patterns/enterprise-b2b-and-migration.md` for wide-table, non-blocking form, OpenUI `$var` cross-filtering, structured slot capsule, and legacy migration diffs.
3. **Tier-2.5 Horizon-13/14/15 Capability Recipes**: Read `references/horizon-13-14-capabilities.md` for `Trigger alignPoint`, crop/tag/picker/form/table upgrades, OpenUI 1.0/1.1 (`root = Widget`, `@Each`, zero-eval AST, Web Component, A2UI v1.0, stateful `in_place` callbacks, Email compiler, quality telemetry), AI workbench (`Bubble`, `Sources.activeKey`, `ArtifactWorkspace`, vendor SSE adapter), progressive `--color-data-1..20` palette, plus Horizon-15 `AIProvider`, `CopilotConversationsDrawer` pin/rename/export, headless `createAIChatStore`/`createAIConversationsStore`, 4-slot `Sender` + `SenderSwitch`, `AttachmentsDropZone`, `RadioGroup`, `Input`/`Textarea` `Intl.Segmenter` count, `Alert`, `AutoTable` resizable/reorderable columns, `Watermark` fullscreen `ImagePreview`, `SearchHighlightLabel`, `BetaSchemaForm` 6 layouts, `SurfaceFormWidget`, streaming partial hydration, `Carousel`/`CodeBlock`/`MarkdownBlock`/`ImageGallery`, and `evaluateOpenUIGoldenSuite`.
3b. **Tier-2.6 Horizon-64+ Cloud-Native, OpenUI & MCP 2025-11-25 Capabilities**: Read `references/horizon-64-plus-capabilities.md` for Horizon-64..67 all-7 anatomy CSS retirements, cloud-native `ProForm` controls, 413-fn OpenUI stdlib, and MCP 2025-11-25 security guard cards.
4. **Tier-3 Exact Component APIs**: Read `references/components-catalog.md` for exact import paths, key props, `$bindable` properties, and semantic `anatomySlots`.
5. **Tier-4 Guardrails & SSR Gates**: Read `references/pitfalls-and-gates.md` before authoring custom CSS, pure-Node SSR routes, timezone pickers, or OpenUI security policies.

## Indexed Component Coverage
- `ai-workspace`: **416** components
- `data-display`: **342** components
- `data-table`: **45** components
- `form-input`: **109** components
- `generative-surface`: **1** components
- `overlay-feedback`: **55** components
- `pro-crud`: **25** components
- `shell-layout`: **57** components

## Workspace CLI Quick Commands
- Pull a page block into local source: `svadmin block add <block-name> --write`
- Compare local edits against upstream block registry: `svadmin block diff <block-name>`
- Compile dual-mode OKLCH / DTCG / Figma theme CSS: `svadmin theme build --seed "#2563eb" --out src/theme.css`
- Refresh this tiered AI coding skill pack: `svadmin setup-agent --write`
- Query offline component/OpenUI/AI guidance via MCP: `svadmin_design_list`, `svadmin_design_info`, `svadmin_design_demo` (`openui-each`, `ai-artifact`, `ai-sdk-sender`).
- Horizon-15/16 AI & OpenUI surfaces: wrap with `AIProvider` (locale `zh-CN`/`en-US`, semantic `classNames`/`styles`, `shortcuts.submit: 'mod+enter'`, `defaultVendor`, `pricingConfig`, `dir`, `allowAttachments`, `telemetry`) inherited across all 12 core AI components; stream inline `<think>`/`<thinking>` reasoning cards via `Response` + `ThinkBlock` (`splitStreamingThinkSegments`); use `Tree` rich `draggable`/`moveTreeNode`, `DatePicker` lazy function `presets` with hover preview, `Transfer` `targetSortable`, `Collapse` `split`, `Progress` `textInside`; and extend OpenUI catalogs with `extendSurfaceCatalog({ add, override, remove })`, `openuiChatSurfaceCatalog`, `generateOpenUIAgentGuide`, `createOpenUITelemetryReporter`, and nested `@Each` containers.
