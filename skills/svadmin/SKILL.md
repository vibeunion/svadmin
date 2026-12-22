---
name: svadmin
description: Build, customize, and debug enterprise Svelte 5 admin applications, ProTable/ProForm workflows, streaming OpenUI generative surfaces, and multi-session AI Copilots with SVAdmin.
---

# SVAdmin Coding-Agent Skill

Use this skill whenever writing or modifying Svelte 5 pages, resources, data tables, forms, themes, or generative OpenUI / Copilot workflows built on `@svadmin/*`.

## Architecture & Package Map
- `@svadmin/core`: Headless `DataProvider`, `AuthProvider`, `AccessControlProvider`, TypeBox resource contracts, and `svadmin-block-registry/v1` diff engine.
- `@svadmin/ui` & `@svadmin/ui/pro`: 86 semantic-slot Svelte 5 components (`AdminApp`, `AutoTable`, `VirtualTable`, `AutoForm`, `ProForm`, `StepsForm`, `RichSelect`, `ComboboxField`, `DatePicker`, `ThemeStudio`), styled `.xlsx` export, hierarchical `autoRowSpan`, and dual-`ResizeObserver` Shadow DOM-safe overlays.
- `@svadmin/surface` & `@svadmin/surface/svelte`: Policy-governed streaming OpenUI Lang runtime, client `@` computed expressions, controlled `Query`/`Mutation` loop, `<LiveOpenUISurfaceBridge>`, `<OpenUIDevtools>`, 1-click `.svelte` eject, and A2UI `v0.9` / Matrix card projection.
- `@svadmin/ai-elements`: Multi-session persistent `<CopilotPanel>`, `<CopilotConversationsDrawer>`, custom `toolRenderers` domain cards, `<CopilotSkillBar>`, `<ThoughtChain>`, and O(log N) virtualized long threads.

## Indexed Component Coverage
- `ai-workspace`: **416** components
- `data-display`: **342** components
- `data-table`: **45** components
- `form-input`: **109** components
- `generative-surface`: **1** components
- `overlay-feedback`: **55** components
- `pro-crud`: **25** components
- `shell-layout`: **57** components

Read `references/components-catalog.md` for exact import paths, key props, `$bindable` properties, snippets, and semantic `anatomySlots`.
Read `references/pitfalls-and-gates.md` before writing custom CSS, SSR routes, time-zone pickers, or OpenUI prompts.

## Workspace CLI Quick Commands
- Pull a page block into local source: `svadmin block add <block-name> --write`
- Compare local edits against upstream block registry: `svadmin block diff <block-name>`
- Compile dual-mode OKLCH / DTCG / Figma theme CSS: `svadmin theme build --seed "#2563eb" --out src/theme.css`
- Refresh this AI coding skill pack: `svadmin setup-agent --write`
