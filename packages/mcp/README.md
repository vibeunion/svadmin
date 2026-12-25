# `@svadmin/mcp`

Model Context Protocol (MCP) server & zero-network Design-System compliance engine for `svadmin`.

## Install

```bash
bun add @svadmin/mcp
```

## 1. Runtime DataProvider & Vibe Governance MCP (`@svadmin/mcp`)

Expose `DataProvider` CRUD operations, zero-hallucination schema inference (`inferFromJSONSchema`, `inferFromDatabaseColumns`), runtime diagnostics, and `scanVibeGovernance` checks to AI agents:

```ts
import { createMCPServer } from '@svadmin/mcp';

const server = createMCPServer({
  dataProvider,
  resources: ['posts', 'users', 'orders'],
});
```

## 2. Offline Design-System MCP & Static Linter (`@svadmin/mcp/design-system`)

Indexes `1,170+` Svelte 5 components, 3-tier OKLCH tokens (`47` groups / `184` component tokens), 7 semantic `data-slot` anatomy modules, canonical `design.md` / `llms-semantic.md` blueprints, and static compliance rules (`SVA001`–`SVA005`) across 8 tools (`svadmin_design_list`, `svadmin_design_info`, `svadmin_design_tokens`, `svadmin_design_anatomy`, `svadmin_design_md`, `svadmin_design_semantic`, `svadmin_design_demo`, `svadmin_design_lint`) and 2 prompts (`svadmin-expert`, `svadmin-page-generator`).

Launch over `stdio` via CLI:

```bash
bunx @svadmin/create vibe mcp
bunx @svadmin/create design-lint src/features --strict
```

License: MIT
