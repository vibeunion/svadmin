---
title: Introduction
description: svadmin — Headless admin framework for Svelte 5
---

**svadmin** is a headless admin framework for Svelte 5 that provides the building blocks for full-featured admin panels. Bring your own backend — svadmin connects to any REST, GraphQL, or custom API.

## What is svadmin?

svadmin is built natively for **Svelte 5 runes** and uses a provider-based architecture that separates concerns cleanly:

- **DataProvider** — CRUD operations against any backend
- **AuthProvider** — Authentication, identity, permissions
- **RouterProvider** — Hash or history-based routing, or bring your own
- **LiveProvider** — Real-time subscriptions via WebSocket or SSE

## Key Features

- 🎯 **Provider Architecture** — Swap backends without changing UI code
- ⚡ **TanStack Query** — Automatic caching, deduplication, background refetch
- 🧩 **Pre-built Components** — AutoTable, AutoForm, CRUD pages, auth pages, CommandPalette, Sheet, Drawer, StepsForm
- 🔠 **27 Field Components** — Complete set of mapped display and input fields (Text, Image, JSON, RichText, Combobox, MultiSelect, Date, Number, Currency, and more)
- 🔑 **Auth System** — 9 hooks + 4 configurable auth page variants
- 📡 **Real-time** — WebSocket & SSE live providers with auto-reconnect
- 🎨 **Themeable** — 9 color presets, the built-in preset by default, light/dark mode, and configurable layout presets
- 🛡️ **Access Control** — Role-based and attribute-based permissions
- 🔍 **Inferencer** — Auto-generate admin UI from sample data or OpenAPI 3.x specs
- 🧱 **Declarative Surfaces** — Render validated, policy-constrained dashboard specs with trusted Svelte components
- 🏷️ **Resource Type Registry** — Compile-time resource name checking + auto type inference
- 🔄 **Mutation Modes** — Pessimistic, optimistic, and undoable mutations
- 📤 **Data Transfer** — CSV export/import with batch support
- 🧰 **Helpers** — `unionFilters`, `unionSorters`, `file2Base64`, `getDefaultFilter`, `getDefaultSortOrder`
- 📦 **24 Data Providers** — REST, Supabase, PocketBase, Appwrite, GraphQL, Elysia, Drizzle ORM, Strapi, Directus, Firebase, Hasura, Sanity, Airtable, Medusa, NestJS variants, search, analytics, and vector databases

## Packages

| Package | Description |
|---------|-------------|
| `@svadmin/core` | Hooks, providers, types, Resource Type Registry, utilities |
| [`@svadmin/ai-elements`](/components/ai-components) | Composable Svelte 5 AI conversation and agent components |
| `@svadmin/ui` | Pre-built Svelte 5 components (Forms, Tables, 27 Fields, shadcn) |
| [`@svadmin/surface`](/guides/declarative-surface) | Validated declarative dashboards with read-only resource bindings |
| [`@svadmin/flow`](/guides/flow) | Optional draggable node canvas for client-side graph editors |
| `@svadmin/simple-rest` | REST API data provider |
| `@svadmin/supabase` | Supabase data + auth + live provider |
| `@svadmin/pocketbase` | PocketBase data + auth + live provider |
| `@svadmin/appwrite` | Appwrite data + auth + live provider |
| `@svadmin/refine-adapter/graphql` | GraphQL data provider |
| `@svadmin/elysia` | Elysia data provider (auto type inference) |
| `@svadmin/drizzle` | Drizzle ORM data provider — SQLite, PostgreSQL, MySQL, D1 |
| `@svadmin/sso` | OIDC/OAuth2 SSO AuthProvider — Okta, Azure AD, Cognito, Keycloak, Google |
| `@svadmin/auth-utils` | Auth utilities — password hashing, session management, TOTP |
| `@svadmin/sveltekit` | SvelteKit integration |
| `@svadmin/refine-adapter/strapi` | Strapi CMS data provider |
| `@svadmin/directus` | Directus data provider |
| `@svadmin/refine-adapter/firebase` | Firebase / Firestore data provider |
| `@svadmin/refine-adapter/hasura` | Hasura GraphQL data provider |
| `@svadmin/sanity` | Sanity.io data provider |
| `@svadmin/refine-adapter/airtable` | Airtable data provider |
| `@svadmin/refine-adapter/medusa` | Medusa Commerce data provider |
| `@svadmin/refine-adapter/nestjs-query` | NestJS GraphQL data provider |
| `@svadmin/refine-adapter/nestjsx-crud` | NestJS CRUD data provider |
| `@svadmin/create` | CLI scaffolding tool |
