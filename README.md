# svadmin

> Headless admin framework for Svelte 5 — bring your own backend
>
> 面向 Svelte 5 的 Headless 管理后台框架 — 自带后端适配

[![npm](https://img.shields.io/npm/v/@svadmin/core?color=ff3e00&label=npm)](https://www.npmjs.com/package/@svadmin/core)
[![license](https://img.shields.io/github/license/vibeunion/svadmin)](LICENSE)

[English](#-features) | [中文](#-特性) | [📖 Documentation / 文档](https://svadmin.nestjs.cn)

---

## ✨ Features

- 🎯 **Headless Architecture** — DataProvider / AuthProvider / RouterProvider / LiveProvider, swap backends freely
- ⚡ **80 Reactive Hooks** — `useList`, `useOne`, `useCreate`, `useUpdate`, `useDelete`, `useTable`, `useForm`, `useSelect`, `useInfiniteList`, `useShow`, `useStepsForm`, `useScopedOutbox`, `useAgentTool`, `useRequest`, `useModal`, `useDrawer`, etc.
- 🔑 **Auth Hooks** — `useLogin`, `useLogout`, `useRegister`, `useForgotPassword`, `useUpdatePassword`, `useGetIdentity`, `useIsAuthenticated`, `useOnError`, `usePermissions`
- 🧩 **Zero-`<style>` Tailwind CSS v4 UI** — `1,497/1,498` pure-Tailwind `.svelte` components across 8 component packages (`AdminApp`, `AutoTable`, `AutoForm`, `ProForm*`, `TableDropdown`, `Layout`, `PagePattern`, `ConfigProvider`, `ThemeSettingsDrawer`, Bits UI accessibility primitives) with 7 self-contained `./tailwind.css` entries
- 🔠 **27 Field Components** — TextField, UrlField, EmailField, BooleanField, TagField, FileField, ImageField, MarkdownField, RichTextField, SelectField, MultiSelectField, RelationField, JsonField, ComboboxField, PasswordInput, DateField, NumberField, CurrencyField, and more
- 🔘 **CRUD Buttons** — CreateButton, EditButton, DeleteButton, ShowButton, ListButton, RefreshButton, ExportButton, ImportButton, SaveButton, CloneButton
- 🛡️ **`<Authenticated>`** — Conditionally render based on auth state with loading/fallback
- ⚙️ **ConfigErrorScreen** — Restrained configuration error screen for missing env vars with copy-to-clipboard
- 🌍 **16 Enterprise Locales & RTL** — Built-in 16 locale packs (`en`, `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `de-DE`, `fr-FR`, `es-ES`, `pt-BR`, `ru-RU`, `ar-EG` [RTL], `he-IL` [RTL], `it-IT`, `nl-NL`, `vi-VN`, `th-TH`, `id-ID`) with CSS logical properties
- 🔐 **Auth & RBAC** — AuthProvider + permission system with resource-level access control
- 🌓 **Dark Mode** — Light / Dark / System with one-click toggle, persisted to localStorage
- 🎨 **Multi-Color Themes** — 9 color palettes. The built-in preset is the default; Neutral, Indigo, Blue, Green, Rose, Orange, Violet, and Stripe remain optional
- 🎨 **3-Tier Perceptual OKLCH & Zero-FOUC** — `Seed -> 10-step OKLCH Map -> Semantic Alias -> 47 Groups / 184 Component Tokens`, `clean-flat` default layout preset, Zero-FOUC storage hydration (`@svadmin/ui/zero-fouc-theme`), 4 density tiers (`mini`/`small`/`default`/`large`), and W3C DTCG `.tokens.json` sync
- 🤖 **Agent-Ready Web & W3C WebMCP** — Built-in `document.modelContext` page tools (`fill` draft prefill vs confirmation-gated `submit`), `/llms.txt`, `/design.md`, `/llms-semantic.md`, and offline Design-System MCP (`bunx @svadmin/create vibe mcp`)
- 📊 **OpenUI Generative Surface (`@svadmin/surface`)** — `119` Rich / `131` total generative widgets, `181` prototype-safe zero-eval `@*` stdlib functions, `$param` reactive cross-filtering, zero-`<style>` `compileSurfaceToSvelte` codegen, and 8-channel IM card compilers
- 🧠 **Enterprise AI Copilot & HITL Suite (`@svadmin/ai-elements`)** — Multi-session `CopilotPanel`, `ToolCallCard`, `ToolApprovalBatchCard`, `CitationVerificationCard`, `KnowledgeIngestionCard`, `AgentHandoffCard`, `BrowserComputerUseCard`, `VoiceSessionTelemetryCard`, and `StructuredOutputValidatorCard`
- 📡 **Real-time** — LiveProvider interface with WebSocket & SSE built-in providers
- 🔀 **RouterProvider** — Pluggable routing with hash and history router providers
- 📋 **Audit Logging** — Pluggable audit handler for tracking admin operations
- 🔍 **Inferencer** — Auto-generate admin UI from sample data or OpenAPI 3.x specs
- 🏷️ **Resource Type Registry** — Compile-time resource name checking via `KnownResources` + auto type inference via `InferData<R>`
- 🧰 **Helpers** — `unionFilters`, `unionSorters`, `file2Base64`, `getDefaultFilter`, `getDefaultSortOrder`, `generateDefaultDocumentTitle`
- 📤 **Data Transfer** — `useExport` / `useImport` for CSV export/import with batch support
- 💾 **Auto-save** — `useForm({ autoSave })` and `<AutoForm autoSave>` share validation and mutation paths
- 🔄 **Optimistic Updates** — Built-in pessimistic / optimistic / undoable mutation modes

## ✨ 特性

- 🎯 **Headless 架构** — DataProvider / AuthProvider / RouterProvider / LiveProvider，自由切换后端
- ⚡ **80 个响应式 Hook** — `useList`、`useOne`、`useCreate`、`useUpdate`、`useDelete`、`useTable`、`useForm`、`useSelect`、`useInfiniteList`、`useShow`、`useStepsForm`、`useScopedOutbox`、`useAgentTool`、`useRequest`、`useModal`、`useDrawer` 等
- 🔑 **Auth Hooks** — `useLogin`、`useLogout`、`useRegister`、`useForgotPassword`、`useUpdatePassword`、`useGetIdentity`、`useIsAuthenticated`、`useOnError`、`usePermissions`
- 🧩 **零 `<style>` 纯 Tailwind CSS v4 UI** — 8 大组件包 `1,497/1,498` 个 `.svelte` 组件实现零 `<style>` 闭环（`AdminApp`、`AutoTable`、`AutoForm`、`ProForm*`、`TableDropdown`、`Layout`、`PagePattern`、`ConfigProvider`、`ThemeSettingsDrawer` 与 Bits UI 无障碍原语），提供 7 个自包含 `./tailwind.css` 样式入口
- 🔠 **27 种字段组件** — TextField、UrlField、EmailField、BooleanField、TagField、FileField、ImageField、MarkdownField、RichTextField、SelectField、MultiSelectField、RelationField、JsonField、ComboboxField、PasswordInput、DateField、NumberField、CurrencyField 等
- 🔘 **CRUD 按钮** — CreateButton、EditButton、DeleteButton、ShowButton、ListButton、RefreshButton、ExportButton、ImportButton、SaveButton、CloneButton
- 🛡️ **`<Authenticated>`** — 根据认证状态条件渲染，支持 loading/fallback
- ⚙️ **ConfigErrorScreen** — 环境变量缺失提示页，克制的企业风格，支持一键复制
- 🌍 **16 语言国际化与 RTL** — 内置 16 套企业语言包（含 `ar-EG`、`he-IL` 从右向左布局）与全量 CSS 逻辑属性
- 🔐 **认证与权限** — AuthProvider + 资源级权限控制
- 🌓 **暗色模式** — 亮色 / 暗色 / 跟随系统，一键切换，持久化到 localStorage
- 🎨 **多色主题** — 9 种配色。默认使用内置配色；Neutral、Indigo、Blue、Green、Rose、Orange、Violet、Stripe 仍可选用
- 🎨 **3 层感知均匀 OKLCH 令牌与 Zero-FOUC** — `种子色 -> 10 阶 OKLCH 色阶 -> 语义别名 -> 47 组 184 项组件令牌`，默认 `clean-flat` 布局预设、Zero-FOUC 主题存储水合、4 档企业密度（`mini`/`small`/`default`/`large`）与 W3C DTCG 双向同步
- 🤖 **Agent-Ready Web 与 W3C WebMCP** — 内置 `document.modelContext` 页面工具（安全预填 `fill` 与确认门禁提交 `submit` 严格分离）、`/llms.txt`、`/design.md`、`/llms-semantic.md` 与离线设计系统 MCP（`bunx @svadmin/create vibe mcp`）
- 📊 **OpenUI 生成式面板（`@svadmin/surface`）** — `119` 个 Rich / `131` 个总生成式组件、`181` 个零 `eval` 原型安全标准库函数（`@*`）、`$param` 客户端联动过滤、零 `<style>` `compileSurfaceToSvelte` 编译落盘与 8 平台 IM 卡片编译器
- 🧠 **企业级 AI 副驾与人机协同套件（`@svadmin/ai-elements`）** — 多会话 `CopilotPanel`、`ToolCallCard`、`ToolApprovalBatchCard`、`CitationVerificationCard`、`KnowledgeIngestionCard`、`AgentHandoffCard`、`BrowserComputerUseCard`、`VoiceSessionTelemetryCard` 与 `StructuredOutputValidatorCard`
- 📡 **实时订阅** — LiveProvider 接口，内置 WebSocket 及 SSE 实现，自动重连
- 🔀 **RouterProvider** — 可插拔路由，内置 Hash 和 History 路由
- 📋 **审计日志** — 可插拔的审计处理器
- 🔍 **推断器（Inferencer）** — 从样本数据或 OpenAPI 3.x 自动生成管理 UI
- 🏷️ **资源类型注册表** — 编译时资源名检查（`KnownResources`）+ 自动类型推断（`InferData<R>`）
- 🧰 **工具函数** — `unionFilters`、`unionSorters`、`file2Base64`、`getDefaultFilter`、`getDefaultSortOrder`、`generateDefaultDocumentTitle`
- 📤 **数据导入导出** — `useExport` / `useImport`，支持 CSV 批量导入导出
- 💾 **自动保存** — `useForm({ autoSave })` 与 `<AutoForm autoSave>` 复用同一校验和写入路径
- 🔄 **乐观更新** — 内置悲观 / 乐观 / 可撤销三种变更模式

## 📦 Packages / 包

### Core / 核心

| Package                  | Description / 描述                                           |
| ------------------------ | ------------------------------------------------------------ |
| `@svadmin/core`          | Hooks, providers, types, utilities, Resource Type Registry   |
| `@svadmin/app`           | Application composition layer: `defineAdminConfig`, plugins, runtime binding, AI manifest |
| `@svadmin/ai-elements`   | Composable Svelte 5 AI conversation and agent UI components |
| `@svadmin/devtools-contract` | JSON-safe DevTools trace, diagnostic, event, and redaction contracts |
| `@svadmin/devtools`     | Headless diagnostics core: collector, provider/resource/route/permission diagnostics |
| `@svadmin/ui`            | Pure-Tailwind CSS v4 Svelte 5 admin UI, ProTable, ProForm & 184 tokens / 纯 Tailwind v4 企业级管理组件库 |
| `@svadmin/ui-enterprise` | Vertical enterprise UI suites (workflows, governance, BI, ops) / 企业级垂直业务套件 |
| `@svadmin/create`        | CLI scaffolding tool / CLI 脚手架工具                        |
| `@svadmin/refine-adapter`| Bridge any @refinedev/* data provider to svadmin / 桥接 Refine 生态数据源 |
| `@svadmin/rest`         | Generic REST data provider bridging @refinedev/rest |
| `@svadmin/sveltekit`     | SvelteKit router integration / SvelteKit 路由集成            |
| `@svadmin/lite`          | SSR-first variant with optional progressive enhancement / SSR 优先，可选渐进增强 |
| `@svadmin/sso`           | OIDC/OAuth2 SSO plugin / 单点登录插件                        |
| `@svadmin/auth-utils`    | Zero-dep auth utilities (password, session, TOTP) / 零依赖认证工具库 |
| `@svadmin/editor`        | Rich-text editor component / 富文本编辑器组件                |
| `@svadmin/mcp`           | MCP (Model Context Protocol) integration / AI 工具集成       |
| `@svadmin/surface`       | Validated declarative dashboards / 严格校验的声明式仪表盘    |
| `@svadmin/flow`          | Optional draggable node canvas / 可选拖拽节点画布           |
| `@svadmin/charts`        | Optional LayerChart statistical charts / 可选高级统计图表   |
| `@svadmin/dock`          | Optional split and dockable workspaces / 可选分栏与停靠工作区 |
| `@svadmin/storage`       | Cloud storage provider and presigned upload toolkit / 云存储与预签名上传套件 |

### Data Providers / 数据适配器

| Package                 | Backend                                      |
| ----------------------- | -------------------------------------------- |
| `@svadmin/simple-rest`  | REST API (zero deps, JWT/Cookie auth)        |
| `@svadmin/jsonapi`      | JSON:API 1.0 specification provider          |
| `@svadmin/meilisearch`  | Meilisearch instant search & faceted engine  |
| `@svadmin/typesense`    | Typesense in-memory typo-tolerant search     |
| `@svadmin/postgrest`    | PostgREST & PostgreSQL REST API provider     |
| `@svadmin/supabase`     | Supabase (data + auth + live)                |
| `@svadmin/drizzle`      | Drizzle ORM (SQLite, PostgreSQL, MySQL, D1)  |
| `@svadmin/pocketbase`   | PocketBase (data + auth + live)              |
| `@svadmin/appwrite`     | Appwrite (data + auth + live)                |
| `@svadmin/refine-adapter/graphql`      | GraphQL                                      |
| `@svadmin/elysia`       | Elysia (auto type inference via Eden Treaty) |
| `@svadmin/refine-adapter/strapi`       | Strapi CMS (REST)                            |
| `@svadmin/refine-adapter/strapi-graphql` | Strapi GraphQL                             |
| `@svadmin/directus`     | Directus                                     |
| `@svadmin/refine-adapter/firebase`     | Firebase / Firestore                         |
| `@svadmin/refine-adapter/hasura`       | Hasura GraphQL                               |
| `@svadmin/sanity`       | Sanity.io                                    |
| `@svadmin/refine-adapter/airtable`     | Airtable                                     |
| `@svadmin/refine-adapter/medusa`       | Medusa Commerce                              |
| `@svadmin/refine-adapter/nestjs-query` | NestJS GraphQL                               |
| `@svadmin/refine-adapter/nestjsx-crud` | NestJS CRUD                                  |
| `@svadmin/elasticsearch`| Full-text search and document provider       |
| `@svadmin/pusher`       | Realtime event provider                     |
| `@svadmin/ably`         | Ably Pub/Sub realtime event provider        |
| `@svadmin/sse`          | Server-Sent Events (SSE) realtime live provider |
| `@svadmin/webhooks`     | Outgoing webhook dispatcher and HMAC signing |
| `@svadmin/clerk`        | External authentication provider            |
| `@svadmin/auth0`        | Auth0 identity and authentication provider  |
| `@svadmin/keycloak`     | Keycloak enterprise OIDC/PKCE authentication provider |
| `@svadmin/kinde`        | Kinde identity and authentication provider  |
| `@svadmin/clickhouse`   | ClickHouse analytical column-oriented OLAP provider |
| `@svadmin/s3`           | Read-only S3-compatible object DataProvider (S3, R2, MinIO). Uploads stay in `@svadmin/storage`. |
| `@svadmin/openfga`      | OpenFGA relationship-based fine-grained access control (ReBAC) |
| `@svadmin/casbin`       | Casbin policy-based authorization and multi-tenant RBAC |
| `@svadmin/cerbos`       | Cerbos policy decision point access control adapter |
| `@svadmin/qdrant`       | Qdrant vector database similarity search & payload store |

The dedicated `@svadmin/parse` wrapper has been retired. Host applications can
initialize a Parse provider and pass it to `createRefineAdapter`; see the
[migration guide](https://svadmin.nestjs.cn/providers/refine-adapter/#parse-provider-migration).
Parse 专用封装已退役，需要接入时由宿主初始化 Provider，再使用通用适配器。

## 🚀 Quick Start / 快速开始

```bash
# Install
bun add @svadmin/core @svadmin/ui @svadmin/ai-elements @svadmin/simple-rest @tanstack/svelte-query
```

### One-Line Setup / 一行配置

```svelte
<script lang="ts">
  import { AdminApp } from '@svadmin/ui';
  import { createSimpleRestDataProvider } from '@svadmin/simple-rest';
  import { resources } from './resources';

  const dataProvider = createSimpleRestDataProvider({
    apiUrl: 'https://jsonplaceholder.typicode.com',
  });
</script>

<AdminApp {dataProvider} {resources} title="My Admin" defaultTheme="system" />
```

### Define Resources / 定义资源

```typescript
import type { ResourceDefinition } from "@svadmin/core";

export const resources: ResourceDefinition[] = [
  {
    name: "products",
    label: "Products",
    fields: [
      { key: "id", label: "ID", type: "number", showInForm: false },
      {
        key: "name",
        label: "Name",
        type: "text",
        required: true,
        searchable: true,
      },
      { key: "price", label: "Price", type: "number", required: true },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "Active", value: "active" },
          { label: "Draft", value: "draft" },
        ],
      },
    ],
  },
];
```

### With Supabase / 使用 Supabase

```svelte
<script lang="ts">
  import { AdminApp } from '@svadmin/ui';
  import {
    createSupabaseDataProvider,
    createSupabaseAuthProvider,
    createSupabaseLiveProvider,
  } from '@svadmin/supabase';
  import { createClient } from '@supabase/supabase-js';
  import { resources } from './resources';
  import Login from './pages/Login.svelte';

  const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY
  );
</script>

<AdminApp
  dataProvider={createSupabaseDataProvider(supabase)}
  authProvider={createSupabaseAuthProvider(supabase)}
  liveProvider={createSupabaseLiveProvider(supabase)}
  {resources}
  title="My App"
>
  {#snippet loginPage()}<Login />{/snippet}
</AdminApp>
```

### With SupaCloud Tasks / 使用 SupaCloud 任务增强

`@supacloud/js` does not replace `@supabase/supabase-js`. It wraps a normal Supabase client and adds task-oriented platform APIs. `@svadmin/supabase` keeps the official Supabase adapters unchanged and exposes the optional `@svadmin/supabase/supacloud` subpath for these task features.

`@supacloud/js` 不是 `@supabase/supabase-js` 的替代品，而是建立在官方 Supabase 客户端之上的平台增强层。`@svadmin/supabase` 会继续保持官方 Supabase 适配器不变，并通过可选子路径 `@svadmin/supabase/supacloud` 提供任务能力接入。

```bash
bun add @svadmin/supabase @supabase/supabase-js @supacloud/js
```

```ts
import { createClient } from '@supabase/supabase-js';
import { createSupaCloudClient } from '@supacloud/js';
import {
  createSupaCloudTaskProvider,
  createSupaCloudTaskLiveProvider,
} from '@svadmin/supabase/supacloud';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

const supacloud = createSupaCloudClient({
  supabase,
  managementApiUrl: import.meta.env.VITE_SUPACLOUD_API_URL,
  projectRef: import.meta.env.VITE_SUPACLOUD_PROJECT_REF,
});

const taskProvider = createSupaCloudTaskProvider({ supacloud });
const taskLiveProvider = createSupaCloudTaskLiveProvider({ supacloud });
```

```ts
const task = await taskProvider.submit('aorist-ai/generate/crop', {
  body: { image_id: 'img_123' },
  idempotencyKey: 'crop-img_123-v1',
});

const finalState = await task.wait();
console.log(finalState.status);
```

```ts
const stop = taskLiveProvider.subscribe({
  resource: 'tasks',
  liveParams: { taskId: 'task_123' },
  callback: (event) => {
    console.log(event.payload);
  },
});

stop();
```

### With Elysia (Type-Safe) / 使用 Elysia（端到端类型安全）

```typescript
// Server: export your Elysia app type
import { Elysia } from "elysia";
const app = new Elysia().get("/posts", () => db.posts.findMany());
export type App = typeof app;

// Client: auto-infer resource types
import { createElysiaDataProvider } from "@svadmin/elysia";
import type { InferResourceMap } from "@svadmin/elysia";
import type { App } from "./server";

// ResourceTypeMap auto-derived from Elysia routes
declare module "@svadmin/core" {
  interface ResourceTypeMap extends InferResourceMap<App> {}
}

const dataProvider = createElysiaDataProvider<App>("http://localhost:3000");
```

### Tailwind v4 CSS-First Integration / Tailwind v4 CSS-First 样式集成

> **Tailwind CSS v4 CSS-First Single-Entry & Companion Package Entries / 原生 Tailwind v4 级联层架构**: Configure `@tailwindcss/vite` in `vite.config.ts` and import `tailwindcss` followed by `@svadmin/ui/tailwind.css` once in your root `src/app.css`. Optional companion packages export self-contained `./tailwind.css` entries (`@svadmin/ui-enterprise/tailwind.css`, `@svadmin/ai-elements/tailwind.css`, `@svadmin/surface/tailwind.css`, `@svadmin/editor/tailwind.css`, `@svadmin/flow/tailwind.css`, `@svadmin/dock/tailwind.css`).
>
> 在 `vite.config.ts` 中注册 `@tailwindcss/vite`（置于 `svelte()` / `sveltekit()` 之前），并在全局 `src/app.css` 顶部按顺序引入 `tailwindcss` 与 `@svadmin/ui/tailwind.css` 单一入口。旧项目可执行 `bunx @svadmin/create migrate --write && bunx @svadmin/create doctor` 一键完成迁移。

**1. Import the UI stylesheet / 引入 UI 样式:**

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
/* Optional companion style entries (import only the packages your app mounts): */
/* @import "@svadmin/ui-enterprise/tailwind.css"; */
/* @import "@svadmin/ai-elements/tailwind.css"; */
/* @import "@svadmin/surface/tailwind.css"; */
/* @import "@svadmin/editor/tailwind.css"; */
/* @import "@svadmin/flow/tailwind.css"; */
/* @import "@svadmin/dock/tailwind.css"; */
```

`@svadmin/ui/tailwind.css` automatically registers cascade layers (`@layer theme, base, components, utilities`), dual dark-mode variant (`@custom-variant dark`), `@source` scanning paths for UI components and `tailwind-variants` recipes, semantic `@theme inline` tokens, and `@layer components` complex anatomy rules so host Tailwind utilities and `cn()` overrides always win cleanly.

`@svadmin/ui/tailwind.css` 自动注册级联层、双暗色模式变体、组件与配方 `@source` 扫描路径、语义化 `@theme inline` 设计令牌以及 `@layer components` 复杂组件解剖样式，确保宿主工具类与 `cn()` 覆盖零特异性冲突。

For the opt-in Surface semantic variants, also import `@svadmin/surface/styles.css` and follow [Surface styling](packages/surface/STYLING.md). The default `svadmin/v1` contract is unchanged.

**Chrome 100 (desktop) / 桌面兼容:** For a Vite 8 production build, use the [example's build target and CSS minifier](example/vite.config.ts). If the host uses `@tailwindcss/vite`, let Vite do the final CSS conversion with `tailwindcss({ optimize: false })`. Chrome/Edge 100+ is the low-cost compatibility baseline: opaque OKLCH tokens fall back to sRGB, and a small number of `:has()`-based state styles may degrade; Chrome/Edge 105+ is the full state-style baseline. This is not a compatibility guarantee for host CSS, optional integrations, or all components.

Vite 8 宿主可参考示例配置，以 Chrome/Edge 100 作为低成本 Chromium 基线。宿主如使用 `@tailwindcss/vite`，关闭其独立优化，由 Vite 统一转换；框架主题的不透明 OKLCH 色值会回退到 sRGB，少量依赖 `:has()` 的状态样式可能降级，Chrome/Edge 105+ 才是完整状态样式基线。宿主自有样式和可选集成仍需单独验收。

**2. Configure Vite `optimizeDeps` / 配置 Vite `optimizeDeps`:**

`@svadmin/ui` ships a pre-built `dist` package containing its distributable `.svelte` components and CSS. Most Vite apps do not need an `optimizeDeps` override. If your monorepo or optional-peer setup does require exclusions, use the current package names below. When using `@svadmin/supabase`, keep it in `optimizeDeps.exclude` to avoid optional-peer/export pre-bundling issues:

`@svadmin/ui` 发布的是预构建 `dist`，其中包含可分发的 `.svelte` 组件与 CSS。大多数 Vite 项目无需配置 `optimizeDeps`；如果 monorepo 或可选 peer 场景确实需要排除，请使用下面的当前包名。使用 `@svadmin/supabase` 时可继续将其放入 `optimizeDeps.exclude`，避免可选 peer/export 的预打包问题：

```typescript
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: ["@svadmin/core", "@svadmin/ai-elements", "@svadmin/ui", "@svadmin/supabase"],
    include: [
      "@svadmin/core > @tanstack/svelte-query",
      "@svadmin/ui > svelte-sonner",
      "@svadmin/ui > bits-ui",
      "@svadmin/ui > @tanstack/svelte-table",
      "@svadmin/ui > @lucide/svelte",
      "isomorphic-dompurify",
    ],
  },
});
```

## 🏗️ `<AdminApp>` Props

| Prop             | Type                            | Required | Default    | Description                                   |
| ---------------- | ------------------------------- | -------- | ---------- | --------------------------------------------- |
| `dataProvider`   | `DataProvider`                  | ✅       | —          | Data source adapter / 数据源适配器            |
| `authProvider`   | `AuthProvider`                  | —        | —          | Auth adapter / 认证适配器                     |
| `routerProvider` | `RouterProvider`                | —        | hash       | Custom router / 自定义路由提供者              |
| `resources`      | `ResourceDefinition[]`          | ✅       | —          | Resource definitions / 资源定义               |
| `title`          | `string`                        | —        | `'Admin'`  | App title / 应用标题                          |
| `defaultTheme`   | `'light' \| 'dark' \| 'system'` | —        | `'system'` | Initial theme / 初始主题                      |
| `themeConfig`    | `ThemeConfig`                   | —        | —          | Theme config (strategy, overrides) / 主题配置 |
| `locale`         | `string`                        | —        | provider locale, otherwise browser auto-detect (`en` during SSR) | Bindable tree-local locale / 可绑定的树级语言 |
| `i18nProvider`   | `I18nProvider`                  | —        | —          | Tree-local translation provider; explicit `locale` takes priority / 树级翻译提供者；显式 `locale` 优先 |
| `dashboard`      | `Snippet`                       | —        | —          | Custom dashboard / 自定义仪表盘               |
| `loginPage`      | `Snippet`                       | —        | —          | Custom login page / 自定义登录页              |
| `loginDefaults`  | `{ identifier?: string; password?: string; hint?: string }` | — | — | Prefill default login credentials / 预填默认登录凭据 |
| `components`     | `Partial<ComponentRegistry>`    | —        | —          | Override default UI components / 覆盖默认组件 |

## 🌓 Dark Mode / 暗色模式

Dark mode works out of the box. Use `defaultTheme` prop or the Sidebar toggle:

暗色模式开箱即用。使用 `defaultTheme` prop 或侧边栏切换按钮：

```svelte
<!-- Follow system / 跟随系统 -->
<AdminApp {dataProvider} {resources} defaultTheme="system" />

<!-- Always dark / 始终暗色 -->
<AdminApp {dataProvider} {resources} defaultTheme="dark" />

<!-- Dark-first strategy for dark-themed apps / 默认暗色的应用 -->
<AdminApp {dataProvider} {resources} themeConfig={{ strategy: 'dark-first' }} />
```

Programmatic control / 编程式控制:

```typescript
import {
  setTheme,
  toggleTheme,
  getTheme,
  getResolvedTheme,
} from "@svadmin/core";

setTheme("dark"); // 'light' | 'dark' | 'system'
toggleTheme(); // toggle between light/dark
getTheme(); // current setting
getResolvedTheme(); // resolved to 'light' or 'dark'
```

## 🎨 Color Themes / 多色主题

Switch between 9 color palettes via sidebar picker or programmatically. The built-in preset is the default:

通过侧边栏选色器或编程式切换 9 种配色，默认是内置配色：

```typescript
import { getColorTheme, setColorTheme, getColorThemes } from "@svadmin/core";
import type { ColorTheme } from "@svadmin/core";

setColorTheme("rose"); // 'default' | 'neutral' | 'indigo' | 'blue' | 'green' | 'rose' | 'orange' | 'violet' | 'stripe'
getColorTheme(); // current color theme
console.log(getColorThemes()); // [{ id: 'neutral', label: 'Neutral', color: '#71717a' }, ...]
```

Available themes / 可用主题: `default` (built-in), `neutral`, `indigo`, `blue`, `green`, `rose`, `orange`, `violet`, `stripe`

## 🏷️ Resource Type Registry / 资源类型注册表

For end-to-end type safety, register your resource types:

注册资源类型以获得端到端类型安全：

```typescript
// Extend the ResourceTypeMap interface (declaration merging)
declare module "@svadmin/core" {
  interface ResourceTypeMap {
    posts: { id: number; title: string; body: string };
    users: { id: number; name: string; email: string };
  }
}

// Now all hooks get compile-time checking:
useList({ resource: "posts" }); // ✅ OK
useList({ resource: "postz" }); // ❌ Compile error — typo caught!
```

## 🔌 Custom DataProvider / 自定义数据源

Implement the `DataProvider` interface to connect any backend:

实现 `DataProvider` 接口即可接入任意后端：

```typescript
import type { DataProvider, BaseRecord } from "@svadmin/core";

const myProvider: DataProvider = {
  getApiUrl: () => "https://api.example.com",
  getList: async ({ resource, pagination, sorters, filters }) => {
    /* ... */
  },
  getOne: async ({ resource, id }) => {
    /* ... */
  },
  create: async ({ resource, variables }) => {
    /* ... */
  },
  update: async ({ resource, id, variables }) => {
    /* ... */
  },
  deleteOne: async ({ resource, id }) => {
    /* ... */
  },
};
```

## 🏗️ Architecture / 架构

```
┌──────────────────────────────────────────┐
│             Your App / 你的应用            │
│   (resources, pages, providers)           │
├──────────────────────────────────────────┤
│  @svadmin/ui · ui-enterprise · surface    │
│  AdminApp · AutoTable · ProForm · OpenUI  │
│  ai-elements · charts · editor · flow     │
├──────────────────────────────────────────┤
│           @svadmin/core                   │
│  80 Hooks · TypeBox 1.x · WebMCP · i18n   │
│  Permissions · Audit · OKLCH Theme        │
│  Browser Storage · Outbox · Resilience    │
├──────────┬───────────┬───────────────────┤
│ /supabase│ /drizzle  │ /simple-rest      │
│ /appwrite│ /graphql  │ /elysia           │
│ /firebase│ /hasura   │ /pocketbase  ...  │
├──────────┴───────────┴───────────────────┤
│       @svadmin/refine-adapter             │
│  Bridge any @refinedev/* provider         │
└──────────────────────────────────────────┘
```

## 📖 Documentation / 文档

Full documentation is available at / 完整文档请访问：

**[svadmin.nestjs.cn](https://svadmin.nestjs.cn)**

## 🤝 Contributing / 贡献

Contributions are welcome! 欢迎贡献！

1. Fork the repo
2. Create your branch (`git checkout -b feat/amazing-feature`)
3. Commit (`git commit -m 'feat: add amazing feature'`)
4. Push (`git push origin feat/amazing-feature`)
5. Open a Pull Request

## 📝 License

MIT
