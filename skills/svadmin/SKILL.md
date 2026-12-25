---
name: svadmin
description: Build, customize, and debug enterprise Svelte 5 admin applications, ProTable/ProForm workflows, streaming OpenUI v1 generative surfaces, and multi-session AI Copilots with SVAdmin.
---

# SVAdmin Coding-Agent Skill (Tiered Reference Pack)

Use this skill whenever writing or modifying Svelte 5 pages, resources, data tables, forms, themes, or generative OpenUI / Copilot workflows built on `@svadmin/*`.

## Progressive Context Loading Order
1. **Tier-1 Architecture & Tokens**: Read `overview/architecture-and-tokens.md` first for package boundaries, 5-tier elevation variables, WCAG/APCA contrast guards, and formulaic `compact` density.
2. **Tier-2 Enterprise Recipes & Migration Diffs**: Read `patterns/enterprise-b2b-and-migration.md` for wide-table, non-blocking form, OpenUI `$var` cross-filtering, structured slot capsule, and legacy migration diffs.
3. **Tier-3 Exact Component APIs**: Read `references/components-catalog.md` for exact import paths, key props, `$bindable` properties, and semantic `anatomySlots`.
4. **Tier-4 Guardrails & SSR Gates**: Read `references/pitfalls-and-gates.md` before authoring custom CSS, pure-Node SSR routes, timezone pickers, or OpenUI security policies.

## Indexed Component Coverage
- `ai-workspace`: **462** components
- `data-display`: **401** components
- `data-table`: **48** components
- `form-input`: **123** components
- `generative-surface`: **66** components
- `overlay-feedback`: **60** components
- `pro-crud`: **29** components
- `shell-layout`: **62** components

## Workspace CLI Quick Commands
- Pull a page block into local source: `svadmin block add <block-name> --write`
- Compare local edits against upstream block registry: `svadmin block diff <block-name>`
- Compile dual-mode OKLCH / DTCG / Figma theme CSS: `svadmin theme build --seed "#2563eb" --out src/theme.css`
- Refresh this tiered AI coding skill pack: `svadmin setup-agent --write`
