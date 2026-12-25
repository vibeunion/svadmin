---
title: Introduction
description: svadmin — Headless, TypeBox-validated, Agent-Ready admin framework for Svelte 5
---

**svadmin** is a headless, TypeBox-validated, Agent-Ready enterprise admin framework built natively on **Svelte 5 Runes** (`$props`, `$state`, `$derived`, `$effect`, Snippets) and **Tailwind CSS v4** cascade layers. Bring your own backend — svadmin connects to REST, PostgREST, Supabase, SupaCloud, Elysia, Drizzle ORM, GraphQL, search engines, vector databases, and fine-grained ReBAC/ABAC engines without coupling UI views to transport code.

## Architectural Pillars

- **Provider Isolation (`@svadmin/core`)** — 80 reactive hooks across `DataProvider`, `AuthProvider`, `AccessControlProvider`, `RouterProvider`, `LiveProvider`, `AuditLogProvider`, and `TaskProvider`. Business views never call raw `fetch()` or `axios`.
- **Closed TypeBox 1.x Contracts** — Model resources (`defineResource`), mutations/commands (`defineCommand`), and controlled IndexedDB browser drafts (`defineDraftContract`) with compile-time `ResourceTypeMap` inference.
- **Pure Tailwind CSS v4 & 3-Tier OKLCH Design System (`@svadmin/ui`)** — `1,497/1,498` zero-`<style>` `.svelte` components across 8 UI packages, 7 self-contained `./tailwind.css` package entries, `Seed -> 10-step OKLCH Map -> Semantic Alias -> 47 Groups / 184 Component Tokens`, `clean-flat` default layout preset, Zero-FOUC storage hydration, 4 density tiers (`mini` / `small` / `default` / `large`), and 16 built-in locales (including RTL `ar-EG` and `he-IL`).
- **Agent-Ready Web & W3C WebMCP** — `AutoTable` and `AutoForm` automatically register live `document.modelContext` tools separating safe draft prefill (`fill`) from confirmation-gated writes (`submit`), paired with `/llms.txt`, `/design.md`, `/llms-semantic.md`, and the offline Design-System MCP server (`bunx @svadmin/create vibe mcp`).
- **OpenUI Generative Surface & Enterprise AI Copilot (`@svadmin/surface` & `@svadmin/ai-elements`)** — `119` Rich / `131` total policy-validated generative surface widgets, `181` prototype-safe zero-eval `@*` stdlib functions, `$param` client-side cross-filtering, zero-`<style>` `compileSurfaceToSvelte` codegen, 8-channel IM card compilers, and multi-session `CopilotPanel` with HITL approval, RAG ingestion, citation verification, computer-use, and A2A agent handoff cards.
- **SSR-First Progressive Enhancement (`@svadmin/lite` & `@svadmin/sveltekit`)** — 100% mapped `656/656` UI-to-Lite SSR parity matrix with native HTML `<form>` actions and zero-JS baseline rendering.

## Workspace Packages (48 Packages)

### Core, UI & Generative Layers

| Package | Description |
| --- | --- |
| `@svadmin/core` | 80 hooks, provider contracts, TypeBox 1.x schemas, Resource Type Registry, 16 locales, WebMCP, controlled IndexedDB outbox/drafts |
| `@svadmin/app` | Application composition layer (`defineAdminConfig`, plugins, provider bundle, request client, initial state, dictionaries, AI manifest) |
| `@svadmin/ui` | Pure-Tailwind CSS v4 Svelte 5 admin UI (`AdminApp`, `AutoTable`, `AutoForm`, `ProForm*`, `TableDropdown`, `ProList`, 184 component tokens) |
| [`@svadmin/ui-enterprise`](/components/enterprise/) | Vertical enterprise suites (ApprovalCenter, Kanban, Gantt, Pivot, Spreadsheet, RBAC Simulator, BI & Ops monitors) |
| [`@svadmin/surface`](/guides/declarative-surface/) | Policy-validated declarative & OpenUI generative dashboards (119 Rich / 131 total widgets, 181 zero-eval stdlib, Svelte 5 & 8-IM compilers) |
| [`@svadmin/ai-elements`](/components/ai-components/) | Composable Svelte 5 AI Copilot, streaming Markdown, HITL batch approval, RAG ingestion, telemetry, and multi-agent handoff cards |
| [`@svadmin/charts`](/components/charts/) | 45+ token-driven statistical SVG/Canvas charts plus optional LayerChart v2 and ECharts subpaths |
| `@svadmin/editor` | Tiptap-based rich-text editor with `@svadmin/editor/tailwind.css` and ProseMirror typography layers |
| [`@svadmin/flow`](/guides/flow/) | Draggable Svelte Flow node canvas and keyboard-accessible `FlowPalette` (`@svadmin/flow/tailwind.css`) |
| `@svadmin/dock` | IDE-style `SplitPane`, `DockLayout`, and `DockWorkspace` (`@svadmin/dock/tailwind.css`) |
| [`@svadmin/lite`](/guides/lite/) | SSR-first progressive-enhancement components with 100% (`656/656`) tracked parity matrix |
| [`@svadmin/sveltekit`](/providers/sveltekit/) | SvelteKit 3 router, SSR load helpers, and Form Actions bridge |
| [`@svadmin/create`](/guides/cli-reference/) | Full-lifecycle CLI (`init`, `infer`, `add`, `block`, `surface`, `theme build`, `design-lint`, `setup-agent`, `vibe mcp`, `doctor`, `swizzle`) |
| [`@svadmin/mcp`](/guides/ai-mcp-and-openui/) | Runtime DataProvider MCP server and offline 8-tool Design-System MCP catalog (`@svadmin/mcp/design-system`) |
| [`@svadmin/devtools`](/guides/devtools/) & `@svadmin/devtools-contract` | Headless query/mutation/permission trace collector, redaction contracts, and Vite inspector |

### Data, Auth, Access, Realtime, Search & Storage Providers

| Category | Packages |
| --- | --- |
| **REST & SQL / ORM** | [`@svadmin/simple-rest`](/providers/data-provider/), `@svadmin/rest`, [`@svadmin/jsonapi`](/providers/jsonapi/), [`@svadmin/postgrest`](/providers/postgrest/), [`@svadmin/drizzle`](/providers/drizzle/), [`@svadmin/elysia`](/providers/elysia/) |
| **BaaS & Headless CMS** | [`@svadmin/supabase`](/providers/supacloud/) (incl. `./supacloud` tasks), [`@svadmin/pocketbase`](/providers/pocketbase/), `@svadmin/appwrite`, `@svadmin/directus`, `@svadmin/sanity`, [`@svadmin/refine-adapter`](/providers/refine-adapter/) (GraphQL, Hasura, Strapi, Firebase, Airtable, Medusa, NestJS) |
| **Identity & Fine-Grained AuthZ** | [`@svadmin/sso`](/providers/sso/), [`@svadmin/auth-utils`](/providers/auth-utils/), [`@svadmin/auth0`](/providers/auth0/), [`@svadmin/clerk`](/providers/clerk/), [`@svadmin/keycloak`](/providers/keycloak/), [`@svadmin/kinde`](/providers/kinde/), [`@svadmin/openfga`](/providers/openfga/), [`@svadmin/casbin`](/providers/casbin/), [`@svadmin/cerbos`](/providers/cerbos/) |
| **Search, Analytics & Vector** | [`@svadmin/meilisearch`](/providers/meilisearch/), [`@svadmin/typesense`](/providers/typesense/), [`@svadmin/elasticsearch`](/providers/elasticsearch/), [`@svadmin/clickhouse`](/providers/clickhouse/), [`@svadmin/qdrant`](/providers/qdrant/) |
| **Realtime, Storage & Webhooks** | [`@svadmin/sse`](/providers/sse/), [`@svadmin/ably`](/providers/ably/), [`@svadmin/pusher`](/providers/pusher/), [`@svadmin/storage`](/providers/storage/), `@svadmin/s3`, [`@svadmin/webhooks`](/providers/webhooks/) |
