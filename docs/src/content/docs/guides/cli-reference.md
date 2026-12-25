---
title: CLI Reference
description: Complete command reference for @svadmin/create (init, mock, infer, add, surface, vibe, doctor, upgrade, migrate, swizzle, eject)
---

`@svadmin/create` (invoked via `bunx @svadmin/create` or `create-svadmin`) provides the full project lifecycle CLI — from scaffolding and OpenAPI codegen to local mocking, block composition, generative Surface-to-Svelte ejection, AI guidance, diagnostics, and source ejection.

## Command Summary

| Command | Purpose | Writes by Default? |
|---------|---------|--------------------|
| `init` | Scaffold a new Vite or SvelteKit 3 admin project | Yes (new directory) |
| `mock` | Start a local CRUD + custom route mock API server | No (HTTP server) |
| `infer` | Infer resources, TypeBox schemas, and Svelte pages from REST / GraphQL / OpenAPI | No (`--write` required) |
| `add` | Add `resource`, `provider`, `auth`, or 22 `block` materials | No (`--write` required) |
| `surface` | Compile JSON `SurfaceSpec` or `surface-dsl` into Svelte 5 blocks or `blocks.v1.json` manifests | No (`--write` required) |
| `vibe` | Manage reference blueprints, catalog search, and read-only MCP stdio server | No (`--write` on `init`) |
| `doctor` | Audit `package.json`, lockfiles, `svadmin.ai.json`, `svadmin.schema.json`, and CSS entries | No |
| `upgrade` | Plan or apply scaffold dependency upgrades with timestamped backup | No (`--write` required) |
| `migrate` | Scan and rewrite deprecated v2 imports, CSS paths, and props | No (`--write` required) |
| `swizzle` | Copy single-file wrappers or full multi-file `--eject` component sources | No (`--write` required) |
| `eject` | Copy core `@svadmin/ui` components directly into `src/components/svadmin` | Yes |
| `block` | Top-level block lifecycle (`block add`, `block diff`, `block list`, `block pack`) with 3-way conflict detection | No (`--write` on `add`/`pack`) |
| `theme` | Compile dual-mode OKLCH / W3C DTCG / Figma CSS & publishable theme packages (`theme build`) | Yes (target output path) |
| `design-lint` | Static compliance linter enforcing Svelte 5 Runes, single-entry Tailwind v4, semantic tokens, and table ergonomics | No |
| `setup-agent` | Emit tiered zero-hallucination AI coding skills (`SKILL.md` + catalog) and IDE MCP configs | No (`--write` required) |

---

## `init`

Create a new svadmin project interactively or via flags:

```bash
bunx @svadmin/create init my-admin --preset enterprise --framework sveltekit --ssr
```

| Flag | Values / Notes |
|------|----------------|
| `--preset` | `supabase`, `rest`, `graphql`, `simple`, `pro`, `enterprise`, `minimal`, `lite` |
| `--framework` | `vite` (default) or `sveltekit` |
| `--ssr` | Enable SvelteKit SSR (`+layout.ts` `ssr = true`, `createSvelteKitHandle`, form actions) |
| `--data-provider` | Override preset (`simple-rest`, `supabase`, `graphql`, `rest`, `directus`, `drizzle`, `elysia`, `pocketbase`, `sanity`, `none`, etc.) |
| `--auth-provider` | Override preset (`mock`, `jwt`, `supabase`, `none`) |
| `--from-openapi` | Path or URL to an OpenAPI 3.0/3.1 spec to generate resources at init time |
| `--locale` | Initial UI locale (defaults to `en`; 17 locales supported) |
| `--registry` | Persist custom npm registry into `.npmrc` and pass to `bun install` |
| `--no-install` | Skip automatic `bun install` |

Scaffolded projects include `vite.config.ts` with guarded `svadminMockVitePlugin` and `svadminDevtoolsVitePlugin` (`@svadmin/devtools/vite`).

---

## `mock`

Start a local development mock server backed by `svadmin.schema.json`, OpenAPI specs, or custom `mock/*.ts` handlers:

```bash
bunx @svadmin/create mock --port 3100 --watch
```

- Serves REST CRUD endpoints with `X-Total-Count`, sorting, pagination, and filtering.
- Supports Express-style `:id` params, `RegExp` route matching, realistic domain faker values, configurable response envelopes, and `--watch` hot-reloading.
- Also available inside Vite dev server via `@svadmin/create/vite-mock-plugin` (`svadminMockVitePlugin`).

---

## `infer`

Infer `ResourceDefinition`, TypeBox `Schema`, Svelte CRUD pages, and typed API clients from REST samples, GraphQL SDL/introspection, or OpenAPI 3.0/3.1 specs:

```bash
bunx @svadmin/create infer --file ./openapi.yaml --out-dir src/resources --write
bunx @svadmin/create infer --url https://api.example.test/users --resource users --write
```

| Flag | Description |
|------|-------------|
| `--file <path>` | Local JSON sample, `.graphql` SDL, or OpenAPI JSON/YAML file |
| `--url <url>` | Remote REST, GraphQL, or OpenAPI endpoint |
| `--type <kind>` | `rest`, `graphql`, or `openapi` |
| `--resource <name>` | Target resource name for single-resource inference |
| `--out-dir <dir>` | Destination directory (default `src/resources`) |
| `--primary-key <key>` | Override primary key field (default `id`) |
| `--header <k:v>` | Custom HTTP header for remote `--url` requests |
| `--write` | Persist generated files (dry-run preview by default) |

---

## `add`

Idempotently add resources, providers, auth wiring, or installable UI page blocks:

```bash
bunx @svadmin/create add resource invoices --write
bunx @svadmin/create add provider supabase --write
bunx @svadmin/create add auth jwt --write
bunx @svadmin/create add block analysis --write
```

### Block Lifecycle (`add block`)

`@svadmin/create` ships **22 installable blocks** (**8 core blocks** such as `dashboard`, `monitor`, `settings`, `approval` + **14 Pro page templates** such as `analysis`, `card-list`, `basic-list`, `search-list`, `basic-form`, `step-form`, `advanced-form`, `basic-detail`, `advanced-detail`, `workplace`, `account-center`, `user-settings`, `result`, `exception`):

```bash
bunx @svadmin/create add block --list
bunx @svadmin/create add block analysis --json
bunx @svadmin/create add block analysis --upgrade --write
bunx @svadmin/create add block analysis --remove --write
```

Installed blocks are tracked in `svadmin.materials.json` with SHA-256 content hashes so `--upgrade` and `--remove` never overwrite locally edited files.

---

## `vibe`

Manage reference customer workspaces and the read-only Vibe MCP server:

```bash
bunx @svadmin/create vibe catalog --query approval
bunx @svadmin/create vibe inspect approval
bunx @svadmin/create vibe init ./my-workspace --write
bunx @svadmin/create vibe mcp
```

- `vibe catalog` / `vibe inspect` — Search and inspect shipped reference pages and architectural boundaries.
- `vibe init` — Generate a strict boundary-checked workspace (`check-architecture.mjs`, `AGENTS.md`, `DESIGN.md`).
- `vibe mcp` — Launch the stdio MCP server exposing `svadmin_vibe_search`, `svadmin_vibe_inspect`, and `svadmin_vibe_preview`.

---

## `doctor`, `upgrade`, & `migrate`

### `doctor`

```bash
bunx @svadmin/create doctor [project-directory]
```

Checks `package.json` dependency drift against `scaffold-manifest.json`, lockfile conflicts, `svadmin.ai.json` / `svadmin.schema.json` validity, CSS entry conflicts, and workspace package exports. Exits `0` when clean, `1` on actionable issues, and `2` on invalid input.

### `upgrade`

```bash
bunx @svadmin/create upgrade [project-directory] --write
```

Previews dependency updates in dry-run mode; with `--write`, creates an exact `package.json.svadmin-backup-<timestamp>` before applying changes while preserving custom scripts and metadata.

### `migrate`

```bash
bunx @svadmin/create migrate [project-directory] --write
```

Upgrades projects to the single-entry Tailwind v4 CSS-first architecture (`@import "tailwindcss"; @import "@svadmin/ui/tailwind.css";`, `@tailwindcss/vite` plugin injection ahead of `svelte()`/`sveltekit()`, `tailwindcss` `4.3.5` alignment, obsolete `postcss.config.*` cleanup, and reversal of all 974 legacy `svadmin-u-*` hashed utility aliases), rewrites legacy v2 imports (`svadmin/core`, `@svadmin/ui/src/*`), `createSvadminTheme` -> `registerColorTheme`, `getRowKey=` -> `primaryKey=`, and reports TypeBox v1 / deprecated alias advisories.

---

## `surface` (alias `compile-surface`)

Compile single or batch directories of generative JSON `SurfaceSpec` (`.surface.json`) and streaming `surface-dsl` (`.dsl` / `.surface`) files into maintainable Svelte 5 Runes (`.svelte`) page blocks or a merged multi-block `blocks.v1.json` team registry, integrated with `svadmin.materials.json` SHA-256 tracking and 5-state `--diff` previews:

```bash
bunx @svadmin/create surface ./specs/revenue.surface.json --block-name revenue-cockpit --write
bunx @svadmin/create surface ./specs/triage.dsl --params ./specs/triage.params.json --out src/pages/Triage.svelte --write
bunx @svadmin/create surface --dir ./specs --registry-name team-surfaces --export-manifest ./registry/blocks.v1.json
bunx @svadmin/create surface --dir ./specs --write
bunx @svadmin/create surface ./specs/revenue.surface.json --block-name revenue-cockpit --diff
```

In `--dir` batch mode, the CLI recursively scans `.dsl`, `.surface`, and `.surface.json` files in deterministic POSIX path order, auto-discovers co-located `<stem>.policy.json` and `<stem>.params.json` sidecars (global `--policy` / `--params` flags take precedence when passed), and fails closed atomically on duplicate `blockName` slugs or any RBAC violation.

| Flag | Description |
|------|-------------|
| `--dir <dir>` | Recursively batch-scan a directory of `.dsl` / `.surface` / `.surface.json` specs (a directory positional path is also auto-detected) |
| `--no-recursive` | Scan only the top-level `--dir` directory without descending into subdirectories |
| `--format <auto\|json\|dsl>` | Input format override (auto-detected by file extension and leading token) |
| `--policy <policy.json>` | Global strict RBAC `SurfacePolicy` allowlist (auto-loads `<stem>.policy.json` sidecars when omitted) |
| `--params <params.json>` | Global `SurfaceParamBindingsSpec` (auto-loads `<stem>.params.json` sidecars when omitted) |
| `--block-name <slug>` | Single-file target block slug (`src/features/<slug>/<Component>.svelte`) |
| `--component-name <Name>` | Single-file PascalCase Svelte 5 component identifier override |
| `--out <file.svelte>` | Single-file standalone `.svelte` output without modifying `svadmin.materials.json` |
| `--registry-name <name>` | Custom `name` field for the exported `svadmin-block-registry/v1` manifest |
| `--export-manifest [file]` | Export a single-block or merged multi-block `svadmin-block-registry/v1` JSON team registry |
| `--diff` | Preview 5-state Unified LCS diffs for a single block or all blocks in `--dir` |
| `--write` / `--upgrade` / `--remove` | Apply single-block or batch write, upgrade, or conflict-safe removal (dry-run by default) |
| `--json` | Emit structured JSON plans for CI pipelines and AI agents |

---

## `swizzle` & `eject`

See the [Component Swizzling](/guides/swizzle/) guide for full details on wrapper mode vs `--eject`:

```bash
bunx @svadmin/create swizzle --list
bunx @svadmin/create swizzle AutoTable --write
bunx @svadmin/create swizzle BetaSchemaForm --eject --write
bunx @svadmin/create eject AutoTable AutoForm
```

### Remote HTTPS Block Registries, Topological Dependencies & Unified Diffs

`create-svadmin add block` supports loading `svadmin-block-registry/v1` manifests over HTTPS with optional SRI / SHA-256 verification (`--registry-sha256`), automatic topological installation of sibling `block:<name>` dependencies declared in `requires`, and non-destructive unified patch previews (`--diff`):

```bash
npx @svadmin/create add block ops-cockpit \
  --block-registry https://materials.example.internal/registry.json \
  --registry-sha256 sha256-<base64-or-64-hex> \
  --diff
```

---

## `block`, `theme build`, `design-lint` & `setup-agent`

First-class developer and AI governance commands built into `@svadmin/create`:

```bash
# 1. Pull or 3-way diff page blocks
bunx @svadmin/create block list
bunx @svadmin/create block add search-table --write
bunx @svadmin/create block diff search-table --json

# 2. Compile dual-mode OKLCH theme CSS or a publishable npm theme package
bunx @svadmin/create theme build --seed "#165DFF" --out src/styles/brand-theme.css

# 3. Run static Design-System & Svelte 5 Runes compliance lint in CI
bunx @svadmin/create design-lint src/features --strict

# 4. Generate tiered AI coding-agent skills (Claude, Cursor, VS Code, Codex) & MCP configs
bunx @svadmin/create setup-agent --target all --mode both --write
bunx @svadmin/create setup-agent --target default --check
```
