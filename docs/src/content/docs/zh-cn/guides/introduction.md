---
title: 介绍
description: svadmin — 面向 Svelte 5 的无头、TypeBox 强契约、Agent-Ready 企业级管理后台框架
---

**svadmin** 是基于 **Svelte 5 Runes**（`$props`、`$state`、`$derived`、`$effect`、Snippets）与 **Tailwind CSS v4** 级联层原生构建的无头（Headless）、TypeBox 强契约、Agent-Ready 企业级管理后台框架。你可以自由接入 REST、PostgREST、Supabase、SupaCloud、Elysia、Drizzle ORM、GraphQL、搜索引擎、向量数据库以及 OpenFGA/Casbin/Cerbos 权限引擎，业务视图代码与底层传输协议彻底解耦。

## 核心架构支柱

- **Provider 严格隔离（`@svadmin/core`）** — 提供 80 个响应式 Hook，覆盖 `DataProvider`、`AuthProvider`、`AccessControlProvider`、`RouterProvider`、`LiveProvider`、`AuditLogProvider` 与 `TaskProvider`；业务视图严禁裸调 `fetch()` 或 `axios`。
- **闭合 TypeBox 1.x 契约** — 使用 `typebox` 统一建模资源（`defineResource`）、命令（`defineCommand`）与受控 IndexedDB 浏览器草稿（`defineDraftContract`），配合 `ResourceTypeMap` 获得编译期资源名与字段类型推断。
- **纯 Tailwind CSS v4 与 3 层 OKLCH 设计系统（`@svadmin/ui`）** — 8 大组件包 `1,497/1,498` 个 `.svelte` 组件达成零 `<style>` 闭环，7 个自包含 `./tailwind.css` 样式入口，`种子色 -> 10 阶 OKLCH 色阶 -> 语义别名 -> 47 组 184 项组件令牌`，默认 `clean-flat` 布局预设、Zero-FOUC 主题水合、4 档企业密度（`mini` / `small` / `default` / `large`）及 16 套内置语言包（含 `ar-EG`、`he-IL` RTL）。
- **Agent-Ready Web 与 W3C WebMCP** — `AutoTable` 与 `AutoForm` 自动向 `document.modelContext` 注册实时页面工具，严格隔离安全草稿预填（`fill`）与需人工确认的写库提交（`submit`），并配套提供 `/llms.txt`、`/design.md`、`/llms-semantic.md` 与离线设计系统 MCP 服务（`bunx @svadmin/create vibe mcp`）。
- **OpenUI 生成式面板与企业级 AI 副驾（`@svadmin/surface` & `@svadmin/ai-elements`）** — 内置 `119` 个 Rich / `131` 个总受控生成式组件、`181` 个零 `eval` 原型安全标准库函数（`@*`）、`$param` 客户端联动过滤、零 `<style>` `compileSurfaceToSvelte` 编译落盘、8 渠道 IM 卡片编译器，以及多会话 `CopilotPanel` 与人机协同审批、RAG 知识入库、引文核查、浏览器接管及多智能体移交卡片。
- **SSR 优先渐进增强（`@svadmin/lite` & `@svadmin/sveltekit`）** — 100% 纳管 `656/656` 组件奇偶矩阵，基于原生 HTML `<form>` 动作实现零 JS 可用的服务端渲染基线。

## 工作区包全景（48 个子包）

### 核心运行时、UI 与生成式层

| 包名 | 说明 |
| --- | --- |
| `@svadmin/core` | 80 个响应式 Hook、Provider 契约、TypeBox 1.x Schema、资源类型注册表、16 语言包、WebMCP、受控 IndexedDB 草稿与发件箱 |
| `@svadmin/app` | 应用组装层（`defineAdminConfig`、插件体系、ProviderBundle、请求客户端、初始状态、数据字典与 AI 清单） |
| `@svadmin/ui` | 纯 Tailwind CSS v4 Svelte 5 企业组件库（`AdminApp`、`AutoTable`、`AutoForm`、`ProForm*`、`TableDropdown`、`ProList`、184 项组件令牌） |
| [`@svadmin/ui-enterprise`](/zh-cn/components/enterprise/) | 企业级垂直业务套件（审批中心、看板、甘特图、透视表、电子表格、权限推演、大屏与运维监控） |
| [`@svadmin/surface`](/zh-cn/guides/declarative-surface/) | 受策略约束的声明式与 OpenUI 生成式面板（119 Rich / 131 总组件、181 零 `eval` 标准库、Svelte 5 代码生成与 8 平台 IM 编译器） |
| [`@svadmin/ai-elements`](/zh-cn/components/ai-components/) | 可组合 Svelte 5 AI 副驾、流式 Markdown、批量工具审批、RAG 入库、会话遥测与多智能体交接卡片 |
| [`@svadmin/charts`](/zh-cn/components/charts/) | 45+ 语义令牌驱动的 SVG/Canvas 统计图表，含可选 LayerChart v2 与 ECharts 子路径 |
| `@svadmin/editor` | 基于 Tiptap 的富文本编辑器，导出 `@svadmin/editor/tailwind.css` 与 ProseMirror 排版桥接层 |
| [`@svadmin/flow`](/zh-cn/guides/flow/) | 基于 Svelte Flow 的可拖拽节点画布与键盘无障碍 `FlowPalette`（`@svadmin/flow/tailwind.css`） |
| `@svadmin/dock` | IDE 风格分栏 `SplitPane`、`DockLayout` 与 `DockWorkspace`（`@svadmin/dock/tailwind.css`） |
| [`@svadmin/lite`](/zh-cn/guides/lite/) | SSR 优先渐进增强组件集，100%（`656/656`）奇偶校验覆盖 |
| [`@svadmin/sveltekit`](/zh-cn/providers/sveltekit/) | SvelteKit 3 路由、SSR 数据加载与 Form Actions 集成 |
| [`@svadmin/create`](/zh-cn/guides/cli-reference/) | 全生命周期 CLI（`init`、`infer`、`add`、`block`、`surface`、`theme build`、`design-lint`、`setup-agent`、`vibe mcp`、`doctor`、`swizzle`） |
| [`@svadmin/mcp`](/zh-cn/guides/ai-mcp-and-openui/) | 运行时 DataProvider MCP 服务与离线 8 工具设计系统 MCP 目录（`@svadmin/mcp/design-system`） |
| [`@svadmin/devtools`](/zh-cn/guides/devtools/) & `@svadmin/devtools-contract` | 无头查询/变更/权限追踪采集器、脱敏契约与 Vite 调试面板 |

### 数据、认证、权限、实时、搜索与存储适配器

| 类别 | 子包 |
| --- | --- |
| **REST 与 SQL / ORM** | [`@svadmin/simple-rest`](/zh-cn/providers/data-provider/)、`@svadmin/rest`、[`@svadmin/jsonapi`](/zh-cn/providers/jsonapi/)、[`@svadmin/postgrest`](/zh-cn/providers/postgrest/)、[`@svadmin/drizzle`](/zh-cn/providers/drizzle/)、[`@svadmin/elysia`](/zh-cn/providers/elysia/) |
| **BaaS 与无头 CMS** | [`@svadmin/supabase`](/zh-cn/providers/supacloud/)（含 `./supacloud` 异步任务）、[`@svadmin/pocketbase`](/zh-cn/providers/pocketbase/)、`@svadmin/appwrite`、`@svadmin/directus`、`@svadmin/sanity`、[`@svadmin/refine-adapter`](/zh-cn/providers/refine-adapter/) |
| **身份认证与细粒度授权** | [`@svadmin/sso`](/zh-cn/providers/sso/)、[`@svadmin/auth-utils`](/zh-cn/providers/auth-utils/)、[`@svadmin/auth0`](/zh-cn/providers/auth0/)、[`@svadmin/clerk`](/zh-cn/providers/clerk/)、[`@svadmin/keycloak`](/zh-cn/providers/keycloak/)、[`@svadmin/kinde`](/zh-cn/providers/kinde/)、[`@svadmin/openfga`](/zh-cn/providers/openfga/)、[`@svadmin/casbin`](/zh-cn/providers/casbin/)、[`@svadmin/cerbos`](/zh-cn/providers/cerbos/) |
| **全文搜索、分析与向量库** | [`@svadmin/meilisearch`](/zh-cn/providers/meilisearch/)、[`@svadmin/typesense`](/zh-cn/providers/typesense/)、[`@svadmin/elasticsearch`](/zh-cn/providers/elasticsearch/)、[`@svadmin/clickhouse`](/zh-cn/providers/clickhouse/)、[`@svadmin/qdrant`](/zh-cn/providers/qdrant/) |
| **实时通信、云存储与 Webhook** | [`@svadmin/sse`](/zh-cn/providers/sse/)、[`@svadmin/ably`](/zh-cn/providers/ably/)、[`@svadmin/pusher`](/zh-cn/providers/pusher/)、[`@svadmin/storage`](/zh-cn/providers/storage/)、`@svadmin/s3`、[`@svadmin/webhooks`](/zh-cn/providers/webhooks/) |
