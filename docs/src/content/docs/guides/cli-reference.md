---
title: CLI Reference
description: Complete command reference for @svadmin/create (init, mock, infer, add, vibe, doctor, upgrade, migrate, swizzle, eject)
---

`@svadmin/create` (invoked via `bunx @svadmin/create` or `create-svadmin`) provides the full project lifecycle CLI — from scaffolding and OpenAPI codegen to local mocking, block composition, AI guidance, diagnostics, and source ejection.

## Command Summary

| Command | Purpose | Writes by Default? |
|---------|---------|--------------------|
| `init` | Scaffold a new Vite or SvelteKit 3 admin project | Yes (new directory) |
| `mock` | Start a local CRUD + custom route mock API server | No (HTTP server) |
| `infer` | Infer resources, TypeBox schemas, and Svelte pages from REST / GraphQL / OpenAPI | No (`--write` required) |
| `add` | Add `resource`, `provider`, `auth`, or 22 `block` materials | No (`--write` required) |
| `vibe` | Manage reference blueprints, catalog search, and read-only MCP stdio server | No (`--write` on `init`) |
| `doctor` | Audit `package.json`, lockfiles, `svadmin.ai.json`, `svadmin.schema.json`, and CSS entries | No |
| `upgrade` | Plan or apply scaffold dependency upgrades with timestamped backup | No (`--write` required) |
| `migrate` | Scan and rewrite deprecated v2 imports, CSS paths, and props | No (`--write` required) |
| `swizzle` | Copy single-file wrappers or full multi-file `--eject` component sources | No (`--write` required) |
| `eject` | Copy core `@svadmin/ui` components directly into `src/components/svadmin` | Yes |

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

Scans and rewrites legacy v2 imports (`svadmin/core`, `@svadmin/ui/src/*`), CSS entries (`@svadmin/ui/dist/app.css`), `createSvadminTheme` -> `registerColorTheme`, `getRowKey=` -> `primaryKey=`, and reports TypeBox v1 / deprecated alias advisories.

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
