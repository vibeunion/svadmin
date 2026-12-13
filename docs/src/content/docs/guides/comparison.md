---
title: Comparison
description: How svadmin compares to Refine, React Admin, AdminJS, and backend-plus-admin platforms
---

svadmin is a headless admin framework for Svelte 5. Refine is the closest
architectural peer: both keep data, auth, access control, routing, and UI
separate. React Admin and AdminJS are React admin frameworks with a more
opinionated UI layer. Directus, Payload, and Filament bundle the backend and the
admin UI together, so they solve a different problem.

Version context: this page describes Refine 5, React Admin 5, AdminJS 7, and the
Svelte 5 line of svadmin. Package versions move quickly; verify details in each
project's documentation before making a decision.

## Arco Design / Arco Pro alignment

Arco Design and Arco Pro are reference points for enterprise UI capability and
workflow coverage. svadmin keeps its native Svelte API and does not provide an
Arco React runtime or API compatibility layer.

### Direct entry points and boundary rules

> **Read this before migrating:** use the native entry point in the second column,
> then assign the stated boundary to the host application. Do not copy an Arco
> call shape into svadmin.

| Area | svadmin entry point | Covered capability | Boundary / host responsibility |
| --- | --- | --- | --- |
| Directory & chunked upload | SPA `FileUpload` (`directory`, `uploadChunk`, `listType="picture-circle"`) and `@svadmin/lite` `LiteDirectoryUpload` | `webkitdirectory` / `directory` selection, chunked upload, multi-file crop/preview, and Lite ZIP fallback | The host still owns path sanitization, permissions, server security validation, and storage persistence |
| Time zones / business calendars | `DateTimeInput`, `DateRangeInput`, `registerDateAdapter`; `FieldRenderer.dateInput` for resources | `timeZone`, `valueMode="instant"`, DST `disambiguation`, `disabledDate`, `presets`, and pluggable date adapters | No workday calendar, scheduling, recurrence engine, or holiday rule set. The host supplies business rules and the server revalidates them in the same time zone |
| Modal / Drawer / Dropdown | `Dialog`, `Sheet`, `DropdownMenu`; aliases `Modal`, `Drawer`, `Dropdown`; `<App>` + `useApp()` / `modalConfirm`, `DropdownButton` | Dialogs, drawers, cascading submenus, `DropdownButton`, imperative `modalConfirm` / `Modal.confirm`, and `ModalForm` / `DrawerForm` | Imperative confirmations run through context-scoped `<App>` / `useApp()` or `modalConfirm` rather than unguarded global singleton DOM injection |
| `Form` / `FormItem` | Declarative `Form` + `FormItem` + `FormList` + `useForm` + `useWatch`, plus schema-first `AutoForm`, `JsonSchemaForm`, `BetaSchemaForm` | Declarative item rules, reactive `useWatch`, schema dependencies, conditional visibility, error summary, auto-save, and unsaved-change protection | Dual ownership: use schema-first `AutoForm` for resource CRUD and declarative `Form`/`FormItem` for custom forms; do not mix both owners on one form surface |
| Portal / Trigger | High-level overlay components, `<Trigger>`, and `ConfigProvider.getPopupContainer` | Configurable popup positioning and overlay mount container; callback receives the trigger or anchor | Low-level portal seams (`PopupPortal`, `Dialog.Trigger`) remain internal implementation details rather than standalone public primitives |

## Framework comparison

| | **svadmin** | **Refine** | **React Admin** | **AdminJS** |
|---|---|---|---|---|
| **Framework** | Svelte 5 | React 18+ | React 18+ | React |
| **Rendering model** | Compiled Svelte components; runes update the DOM directly | React virtual DOM | React virtual DOM | React virtual DOM |
| **Headless** | ✅ Core providers and hooks are UI-independent | ✅ | Partial | ❌ |
| **Query layer** | TanStack Query for Svelte | TanStack Query for React | `ra-core` | Custom |
| **Type model** | Strict generics + `ResourceTypeMap` | Strict generics | TypeScript support | Minimal |
| **SSR** | SvelteKit, plus `@svadmin/lite` for server-driven/low-JS pages | Next.js / Remix SSR with hydration | Next.js SSR with hydration | Express |
| **First-party UI** | shadcn-svelte components (`@svadmin/ui`) | Integrations for Ant Design, MUI, and Mantine; UI remains your choice | Material UI | AdminJS UI |
| **Bring your own UI kit** | ✅ Core hooks are headless | ✅ | Partial | ❌ |
| **Current major line** | Pre-1.0 packages | 5.x | 5.x | 7.x |

## Data provider ecosystem

| Backend | **svadmin** | **Refine** | **React Admin** |
|---------|-----------|-----------|----------------|
| REST API | ✅ `@svadmin/simple-rest`, `@svadmin/rest` | ✅ `@refinedev/simple-rest`, `@refinedev/rest` | ✅ `ra-data-simple-rest` |
| Supabase | ✅ `@svadmin/supabase` | ✅ `@refinedev/supabase` | Community |
| GraphQL | ✅ `@svadmin/refine-adapter/graphql` | ✅ `@refinedev/graphql` | ✅ `ra-data-graphql` |
| Drizzle ORM | ✅ `@svadmin/drizzle` | Community | Community |
| Firebase | ✅ `@svadmin/refine-adapter/firebase` | Community | ✅ `ra-data-firebase` |
| PocketBase | ✅ `@svadmin/pocketbase` | Community | Community |
| Appwrite | ✅ `@svadmin/appwrite` | ✅ `@refinedev/appwrite` | Community |
| Strapi | ✅ `@svadmin/refine-adapter/strapi`, `@svadmin/refine-adapter/strapi-graphql` | ✅ `@refinedev/strapi-v4`, `@refinedev/strapi-graphql` | ✅ `ra-strapi-rest` |
| Directus | ✅ `@svadmin/directus` | Community | Community |
| Hasura | ✅ `@svadmin/refine-adapter/hasura` | ✅ `@refinedev/hasura` | ✅ `ra-data-hasura` |
| NestJS | ✅ `@svadmin/refine-adapter/nestjs-query`, `@svadmin/refine-adapter/nestjsx-crud` | ✅ `@refinedev/nestjs-query`, `@refinedev/nestjsx-crud` | Community |
| Elysia (Bun) | ✅ `@svadmin/elysia` | Community | Community |
| Airtable | ✅ `@svadmin/refine-adapter/airtable` | Community | ✅ `ra-data-airtable` |
| Medusa | ✅ `@svadmin/refine-adapter/medusa` | ✅ `@refinedev/medusa` | Community |
| Sanity | ✅ `@svadmin/sanity` | Community | Community |
| Full-text search | ✅ `@svadmin/elasticsearch`, `@svadmin/meilisearch`, `@svadmin/typesense` | Community | Community |
| Analytical / vector data | ✅ `@svadmin/clickhouse`, `@svadmin/qdrant` | Community | Community |
| Cloud storage | ✅ `@svadmin/storage`, `@svadmin/s3` | Community | Community |
| Realtime events | ✅ `@svadmin/pusher`, `@svadmin/ably`, `@svadmin/sse` | ✅ Live provider ecosystem | ❌ Polling only |
| External authentication | ✅ `@svadmin/clerk`, `@svadmin/auth0`, `@svadmin/kinde`, `@svadmin/keycloak` | ✅ Auth provider ecosystem | Community |

svadmin currently ships 24 first-party data providers, plus the
[`@svadmin/rest`](/providers/data-provider#generic-rest-bridge) bridge and the
read-only [`@svadmin/s3`](/providers/data-provider#s3-compatible-object-listing)
object listing. The [`@svadmin/refine-adapter`](/providers/refine-adapter) can
bridge any remaining Refine data provider.

## Feature comparison

### Architecture

| Feature | **svadmin** | **Refine** | **React Admin** |
|---------|-----------|-----------|----------------|
| Provider pattern | ✅ | ✅ | ✅ |
| Reuse Refine providers | ✅ Data / Auth / AccessControl / Notification / Live adapters | — | — |
| Multiple data providers | ✅ | ✅ | ✅ |
| Auth provider | ✅ | ✅ | ✅ |
| Live provider | ✅ WebSocket / SSE / Supabase / Ably / Firebase / GraphQL subscriptions | ✅ WebSocket / SSE / Supabase / Ably / Firebase / GraphQL subscriptions | ❌ Polling only |
| Access control | ✅ RBAC + ABAC + CASL + Casbin + Cerbos + Permit.io | ✅ RBAC + ABAC + Casbin / Cerbos / Permit.io | ✅ RBAC |
| SSO (OIDC/OAuth2) | ✅ `@svadmin/sso` plugin | ✅ Auth0 / Keycloak and other provider integrations | ❌ No first-party SSO |
| Router agnostic | ✅ Hash / SvelteKit | ✅ React Router / Next | ✅ React Router |
| i18n | ✅ | ✅ | ✅ |
| SSR | ✅ SvelteKit SSR; `@svadmin/lite` adds server-driven, optional-enhancement pages | ✅ Next.js / Remix SSR with hydration | ✅ Next.js SSR with hydration |

### Data and mutations

| Feature | **svadmin** | **Refine** | **React Admin** |
|---------|-----------|-----------|----------------|
| Optimistic updates | ✅ | ✅ | ✅ |
| Undoable mutations | ✅ | ✅ | ✅ |
| CSV import/export | ✅ Built-in | ✅ `useImport` / `useExport` | Community |
| Auto-save | ✅ `useForm` / `AutoForm` + `AutoSaveIndicator` | ✅ `useForm` autoSave + AutoSaveIndicator | ❌ DIY |
| Field inferencer | ✅ Sample data + OpenAPI | ✅ Sample data | ❌ |
| Filter operators | 28 field operators + keyed `and` / `or` | 28 field operators + keyed `and` / `or` | Backend-dependent |

### UI components

| Feature | **svadmin** | **Refine** | **React Admin** |
|---------|-----------|-----------|----------------|
| AutoTable | ✅ Zero-config + pinning, `stickyHeader`, `toolbarTabs`, column `align`/`ellipsis`/`copyable`/`tooltip`, drag resize, column ordering, `draggableRows`, grouped headers, `cellSpan`, radio/predicate selection, `actionRef`, polling, `filterMode="light"`, `viewMode="card"` | ❌ Requires composing a UI kit | ✅ `<DataGrid>` |
| AutoForm | ✅ Zero-config + collapsible groups, horizontal/inline/readonly modes, `convertValues`/`transformValues`, async `FormDependency`, closed `disabledWhen`/`requiredWhen`/arithmetic `computed`, draggable `DynamicFormList`, `ModalForm`/`DrawerForm`/`ModalStepsForm` | ❌ Requires composing a UI kit | ✅ `<SimpleForm>` |
| Field & layout composition | 30+ exported field components (`digitRange`, `segmented`, `slider`, `otp`), `NumberInput` (`controls`, `formatter`/`parser`, `stringMode`), column `TimePicker`/`TimeRangePicker`/`DateTimePicker`, hover & `disabledTime` `DateRangePanel`, multi-date & year/month `Calendar`, chunked/directory `FileUpload` + `ImagePreviewGroup`, `Transfer` pagination, countUp `Statistic`, resizable/push `Sheet`, fullscreen `Dialog`, `ChartContainer` SVG/CSV export + data table, `useAdminFeedback()` | UI-kit dependent | 20+ types |
| Dark mode & i18n | ✅ Light / Dark / System + Grayscale / High Contrast + orthogonal `densityPreset` (`compact`/`default`/`comfortable`) + full 17-locale `@svadmin/core/locales` parity (incl. `ar-EG`, `he-IL` RTL) | UI-kit dependent | ✅ |
| Color & token export | ✅ 9 built-in presets + solid/gradient 2D HSV/Alpha `ColorPicker`, live radius/font-size/font-family/semantic color tokens & bidirectional CSS / Tailwind `@theme` / W3C DTCG / JSON export & import | UI-kit dependent | ✅ |
| Layered UI imports | ✅ `@svadmin/ui/primitives`, `@svadmin/ui/pro`, `@svadmin/ui/enterprise` | Bring your own UI kit | Monolithic MUI bundle |
| Auth page shell | ✅ `AuthPageShell` + multi-mode split `LoginPage` (account / OTP / QR) & `AdminLockController` | UI-kit dependent | ✅ |
| Command palette | ✅ Built-in | ✅ `@refinedev/kbar` | ❌ |
| Permission matrix | ✅ Built-in component | No official component | DIY |
| Audit JSON snapshot viewer | ✅ Built-in component | ✅ Core `auditLogProvider` | DIY |
| Tenant switcher | ✅ `TenantSwitcher` component; host wires tenant state | DIY | DIY |
| UI kit flexibility | 🔶 shadcn-svelte first-party; headless users can bring their own | ✅ Ant Design / MUI / Mantine integrations | 🔶 Material UI |

### Developer experience

| Feature | **svadmin** | **Refine** | **React Admin** |
|---------|-----------|-----------|----------------|
| Resource Type Registry | ✅ Compile-time | ❌ | ❌ |
| End-to-end type inference | ✅ via Elysia / Drizzle | ❌ | ❌ |
| CLI scaffolding | ✅ `@svadmin/create` with init (`--preset simple\|pro\|enterprise`, `--framework vite\|sveltekit`, `--ssr`), 22 Pro/feature `add block` templates, infer (`--from-openapi`), `mock`, swizzle, doctor, upgrade, migrate | ✅ `create-refine-app` + Refine CLI | ✅ `create-react-admin` |
| Overtime tracking | ✅ `useLoadingOvertime` | ✅ `useLoadingOvertime` | ❌ |
| Steps form | ✅ `useStepsForm` | ✅ | ❌ |
| Component customization | ✅ `svadmin swizzle` | Community | ❌ |
| Code and schema inference | ✅ `svadmin infer` | Community | ❌ |
| DevTools | ✅ Headless diagnostics + `DevTools` component | ✅ Refine DevTools | ❌ |

### AI and intelligence

| Feature | **svadmin** | **Refine** | **React Admin** |
|---------|-----------|-----------|----------------|
| AI chat integration | ✅ ChatProvider (streaming + sync) | Not a core package | ❌ |
| Admin context injection | ✅ ChatContext injects the current resource/view | DIY | DIY |
| Tool calling + approval gates | ✅ AgentProvider + AdminTool + `needsApproval` | DIY | DIY |
| Command palette AI mode | ✅ ⌘K natural-language mode | ❌ | ❌ |
| Field inference | ✅ Sample data + OpenAPI | ✅ Sample data | ❌ |
| Agent-ready scaffolding | ✅ `AGENTS.md` generated by the CLI | Not built into core | ❌ |
| MCP data gateway | ✅ `@svadmin/mcp` | Not built into core | ❌ |
| Vendor AI code generation | Not a first-party product | Check the vendor's current AI offering | ❌ |

> **Positioning**: Refine is the stronger choice for React teams that want
> multiple UI-kit integrations and the largest third-party ecosystem. svadmin is
> for Svelte 5 teams that want headless admin primitives, first-party
> AutoTable/AutoForm, a server-driven low-JS option, and runtime AI. AI product
> offerings change quickly, so verify current capabilities before committing.

## Backend-plus-admin platforms

Directus, Payload, and Filament are not drop-in replacements for a headless
admin framework. They include the backend, schema, API, and admin UI. Choose one
when you want the whole stack; choose svadmin when the backend already exists or
must remain independent.

| | **svadmin** | **Directus** | **Payload** | **Filament** |
|---|---|---|---|---|
| **Category** | Headless admin framework | Data platform + admin app | Backend / CMS + admin app | PHP admin panel |
| **Backend included** | ❌ Bring your own | ✅ | ✅ | ✅ Laravel |
| **Frontend stack** | Svelte 5 | Vue-based admin | React / Next.js | PHP / Livewire |
| **Use existing API** | ✅ DataProvider adapters | Limited | Limited | Eloquent-first |
| **Best fit** | Custom admin on an existing backend | Content/data platform teams | Next.js product teams | Laravel teams |

## When to choose svadmin

- **You are building on Svelte 5** — svadmin provides headless admin APIs and
  first-party shadcn-svelte components designed for runes.
- **You want first-party table and form ergonomics** — `AutoTable`, `AutoForm`,
  CRUD pages, settings pages, and auth pages are included.
- **You need to connect an existing backend** — 24 first-party data providers
  plus the Refine adapter cover REST, GraphQL, databases, search, and storage.
- **You want direct database access** — `@svadmin/drizzle` skips the API layer
  for SQLite, PostgreSQL, MySQL, and Cloudflare D1.
- **You need a server-driven or low-JS option** — `@svadmin/lite` renders
  server-first pages with optional progressive enhancement.
- **You want strong type safety** — `ResourceTypeMap` plus Elysia/Drizzle
  inference.
- **You want runtime AI inside the admin** — ChatProvider, AgentProvider, tool
  approval gates, and the MCP gateway ship as packages.
- **You want full-control form variants & route isolation** — App-wide `ControlVariant` (`outlined`/`filled`/`borderless`/`underlined`), `AutoTable` `request`/`fieldDefs`/`summaryColumns`/expandable tree/`virtual`/`headerFilter`/`multiSort`/`rowClassName`/`onRowClick`, route-level `ErrorBoundary` isolation (`isolateRouteErrors`), `CheckboxGroup` (+ `LiteCheckboxGroup`), standalone local `AutoComplete`, `App`/`useApp`/`modalConfirm`, `useBreakpoint`, P2 primitives (`InputSearch`, `ButtonGroup`, `CardMeta`/`CardGrid`, `DropdownButton`, `CheckableTag`, `DirectoryTree`, `StatisticTimer`, `FloatButtonBackTop`, `RadioItem`, `TypographyParagraph`, `LayoutHeader`/`Sider`/`Content`/`Footer`), 15 `@svadmin/charts` visualizations, 15 `@svadmin/core/locales` + `ar-EG`/`he-IL` RTL + logical CSS utilities, live `@svadmin/ui` docs demos, and Storybook `play()` suites.

## When to choose Refine

- **You are on React** — Refine's ecosystem is mature and React-focused.
- **You need multiple official UI-kit integrations** — Ant Design, MUI, and
  Mantine are supported.
- **You need the largest community** — More third-party integrations, tutorials,
  and templates.

## When to choose React Admin

- **You want a batteries-included Material UI admin** — The most complete
  out-of-the-box UI in this comparison.
- **You need commercial support** — React Admin has commercial backing and
  support options.
- **You need complex list views** — DataGrid inline editing and advanced
  filtering.

## When not to choose svadmin

- **Your team is React-only and wants official UI-kit integrations** — Refine or
  React Admin will fit faster.
- **You need a bundled backend and admin UI today** — Directus, Payload, or
  Filament cover that scope.
- **You require a stable 1.0 API and long-term support contract today** — svadmin
  packages are still pre-1.0; evaluate the upgrade policy for your risk profile.
- **You need a large plugin marketplace** — Refine's ecosystem is larger.

Performance depends on the route, data volume, and selected packages. Measure a
production build with the same feature set instead of relying on framework-level
claims.
