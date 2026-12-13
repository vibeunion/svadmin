---
title: 框架与企业 UI 对比
description: svadmin 与 Arco Design、Arco Pro、Refine、React Admin、AdminJS 以及后端一体化平台的对比
---

svadmin 是面向 Svelte 5 的 Headless 管理后台框架。Refine 是最接近的架构同类：
两者都把数据、认证、权限、路由和 UI 解耦。React Admin 和 AdminJS 是 React
管理后台框架，UI 层更偏一体化。Directus、Payload、Filament 把后端和管理界面
打包在一起，解决的是另一类问题。

版本背景：本页按 Refine 5、React Admin 5、AdminJS 7 和 svadmin 的 Svelte 5
产品线描述。各项目版本迭代较快，做决策前请以官方文档为准。

Arco Design 与 Arco Pro 在本文中作为企业 UI 组件和页面工作流的参考对象，
用于检查能力覆盖与交互边界，不代表 svadmin 提供 Arco 的运行时或 API 兼容层。

## 框架总览

| | **svadmin** | **Refine** | **React Admin** | **AdminJS** |
|---|---|---|---|---|
| **框架** | Svelte 5 | React 18+ | React 18+ | React |
| **渲染模型** | Svelte 编译组件，runes 直接更新 DOM | React 虚拟 DOM | React 虚拟 DOM | React 虚拟 DOM |
| **Headless** | ✅ Core 的 Provider 和 Hook 与 UI 无关 | ✅ | 部分 | ❌ |
| **查询层** | TanStack Query for Svelte | TanStack Query for React | `ra-core` | 自定义 |
| **类型模型** | 严格泛型 + `ResourceTypeMap` | 严格泛型 | TypeScript 支持 | 较少 |
| **SSR** | SvelteKit；`@svadmin/lite` 支持服务端驱动/低 JS 页面 | Next.js / Remix SSR（需要 hydration） | Next.js SSR（需要 hydration） | Express |
| **官方 UI** | shadcn-svelte 组件（`@svadmin/ui`） | Ant Design / MUI / Mantine 集成，UI 仍由你选择 | Material UI | AdminJS UI |
| **自带 UI 套件** | ✅ Core Hook 可完全 headless 使用 | ✅ | 部分 | ❌ |
| **当前主版本** | 1.0 之前的 0.x 包 | 5.x | 5.x | 7.x |

## 数据提供器生态

| 后端 | **svadmin** | **Refine** | **React Admin** |
|------|-----------|-----------|----------------|
| REST API | ✅ `@svadmin/simple-rest`、`@svadmin/rest` | ✅ `@refinedev/simple-rest`、`@refinedev/rest` | ✅ `ra-data-simple-rest` |
| Supabase | ✅ `@svadmin/supabase` | ✅ `@refinedev/supabase` | 社区 |
| GraphQL | ✅ `@svadmin/refine-adapter/graphql` | ✅ `@refinedev/graphql` | ✅ `ra-data-graphql` |
| Drizzle ORM | ✅ `@svadmin/drizzle` | 社区 | 社区 |
| Firebase | ✅ `@svadmin/refine-adapter/firebase` | 社区 | ✅ `ra-data-firebase` |
| PocketBase | ✅ `@svadmin/pocketbase` | 社区 | 社区 |
| Appwrite | ✅ `@svadmin/appwrite` | ✅ `@refinedev/appwrite` | 社区 |
| Strapi | ✅ `@svadmin/refine-adapter/strapi`、`@svadmin/refine-adapter/strapi-graphql` | ✅ `@refinedev/strapi-v4`、`@refinedev/strapi-graphql` | ✅ `ra-strapi-rest` |
| Directus | ✅ `@svadmin/directus` | 社区 | 社区 |
| Hasura | ✅ `@svadmin/refine-adapter/hasura` | ✅ `@refinedev/hasura` | ✅ `ra-data-hasura` |
| NestJS | ✅ `@svadmin/refine-adapter/nestjs-query`、`@svadmin/refine-adapter/nestjsx-crud` | ✅ `@refinedev/nestjs-query`、`@refinedev/nestjsx-crud` | 社区 |
| Elysia (Bun) | ✅ `@svadmin/elysia` | 社区 | 社区 |
| Airtable | ✅ `@svadmin/refine-adapter/airtable` | 社区 | ✅ `ra-data-airtable` |
| Medusa | ✅ `@svadmin/refine-adapter/medusa` | ✅ `@refinedev/medusa` | 社区 |
| Sanity | ✅ `@svadmin/sanity` | 社区 | 社区 |
| 全文检索 | ✅ `@svadmin/elasticsearch`、`@svadmin/meilisearch`、`@svadmin/typesense` | 社区 | 社区 |
| 分析/向量数据 | ✅ `@svadmin/clickhouse`、`@svadmin/qdrant` | 社区 | 社区 |
| 云存储 | ✅ `@svadmin/storage`、`@svadmin/s3` | 社区 | 社区 |
| 实时事件 | ✅ `@svadmin/pusher`、`@svadmin/ably`、`@svadmin/sse` | ✅ Live Provider 生态 | ❌ 仅轮询 |
| 外部身份认证 | ✅ `@svadmin/clerk`、`@svadmin/auth0`、`@svadmin/kinde`、`@svadmin/keycloak` | ✅ Auth Provider 生态 | 社区 |

svadmin 目前提供 24 个第一方数据提供器，另有
[`@svadmin/rest`](/zh-cn/providers/data-provider#通用-rest-桥接) 桥接和只读的
[`@svadmin/s3`](/zh-cn/providers/data-provider#s3-兼容对象列表)
对象列表。剩余 Refine 数据源可以通过
[`@svadmin/refine-adapter`](/zh-cn/providers/refine-adapter) 桥接。

## 功能对比

### 架构

| 功能 | **svadmin** | **Refine** | **React Admin** |
|------|-----------|-----------|----------------|
| Provider 模式 | ✅ | ✅ | ✅ |
| 复用 Refine Provider | ✅ Data / Auth / AccessControl / Notification / Live 适配器 | — | — |
| 多数据源 | ✅ | ✅ | ✅ |
| 认证提供器 | ✅ | ✅ | ✅ |
| 实时订阅 | ✅ WebSocket / SSE / Supabase / Ably / Firebase / GraphQL subscriptions | ✅ WebSocket / SSE / Supabase / Ably / Firebase / GraphQL subscriptions | ❌ 仅轮询 |
| 权限控制 | ✅ RBAC + ABAC + CASL + Casbin + Cerbos + Permit.io | ✅ RBAC + ABAC + Casbin / Cerbos / Permit.io | ✅ RBAC |
| SSO（OIDC/OAuth2） | ✅ `@svadmin/sso` 插件 | ✅ Auth0 / Keycloak 等 Provider 集成 | ❌ 无第一方 SSO |
| 路由无关 | ✅ Hash / SvelteKit | ✅ React Router / Next | ✅ React Router |
| 国际化 | ✅ | ✅ | ✅ |
| SSR | ✅ SvelteKit SSR；`@svadmin/lite` 提供服务端驱动、可选渐进增强页面 | ✅ Next.js / Remix SSR（需要 hydration） | ✅ Next.js SSR（需要 hydration） |

### 数据与变更

| 功能 | **svadmin** | **Refine** | **React Admin** |
|------|-----------|-----------|----------------|
| 乐观更新 | ✅ | ✅ | ✅ |
| 可撤销变更 | ✅ | ✅ | ✅ |
| CSV 导入导出 | ✅ 内置 | ✅ `useImport` / `useExport` | 社区 |
| 自动保存 | ✅ `useForm` / `AutoForm` + `AutoSaveIndicator` | ✅ `useForm` autoSave + AutoSaveIndicator | ❌ 需自行实现 |
| 字段推断器 | ✅ 样本数据 + OpenAPI | ✅ 样本数据 | ❌ |
| 过滤运算符 | 28 种字段运算符 + 带 key 的 `and` / `or` | 28 种字段运算符 + 带 key 的 `and` / `or` | 取决于后端 |

### UI 组件

| 功能 | **svadmin** | **Refine** | **React Admin** |
|------|-----------|-----------|----------------|
| AutoTable | ✅ 零配置 + 固定列、拖拽调宽、列序移动、`draggableRows`、分组表头、`cellSpan`、单选/条件禁用、`actionRef`、轮询、`filterMode="light"` 与卡片视图切换 | ❌ 需要自行组合 UI 套件 | ✅ `<DataGrid>` |
| AutoForm | ✅ 零配置 + 可折叠分组、horizontal/inline/readonly 布局、`convertValues`/`transformValues`、异步 `FormDependency`、可拖拽 `DynamicFormList`、`ModalForm`/`DrawerForm`/`ModalStepsForm` | ❌ 需要自行组合 UI 套件 | ✅ `<SimpleForm>` |
| 字段与布局组合 | 30+ 导出字段、分栏 `TimePicker`/`TimeRangePicker`/`DateTimePicker`、月/年视图 `Calendar`、分片与目录 `FileUpload` + `ImagePreviewGroup`、分页 `Transfer`、动画 `Statistic`、多向推拉 `Sheet`、可拖拽全屏 `Dialog` 与可导出 `ChartContainer` | 依赖 UI 套件 | 20+ 种 |
| 深色模式 | ✅ 浅色 / 深色 / 跟随系统 + RTL | 依赖 UI 套件 | ✅ |
| 配色预设 | ✅ 9 套内置预设 + 自定义品牌主色拾色器与配置 JSON 导出 | 依赖 UI 套件 | ✅ |
| 分层子路径导出 | ✅ `@svadmin/ui/primitives`、`@svadmin/ui/pro`、`@svadmin/ui/enterprise` | 自行选择 UI 套件 | 整体 MUI 套件 |
| 认证页面外壳 | ✅ `AuthPageShell` + 多模式分屏 `LoginPage`（账号/OTP/扫码）+ `AdminLockController` | 依赖 UI 套件 | ✅ |
| 命令面板 | ✅ 内置 | ✅ `@refinedev/kbar` | ❌ |
| 权限矩阵 | ✅ 内置组件 | 官方未提供组件 | 需自行实现 |
| 审计 JSON 快照 | ✅ 内置组件 | ✅ Core `auditLogProvider` | 需自行实现 |
| 租户切换器 | ✅ `TenantSwitcher` 组件；租户状态由宿主接入 | 需自行实现 | 需自行实现 |
| UI 套件灵活性 | 🔶 第一方 shadcn-svelte；headless 用户可自带 UI | ✅ Ant Design / MUI / Mantine 集成 | 🔶 Material UI |

### 开发体验

| 功能 | **svadmin** | **Refine** | **React Admin** |
|------|-----------|-----------|----------------|
| 资源类型注册表 | ✅ 编译时检查 | ❌ | ❌ |
| 端到端类型推导 | ✅ Elysia / Drizzle | ❌ | ❌ |
| 脚手架与文档沙箱 | ✅ `@svadmin/create`，含 init（`--preset simple\|pro\|enterprise`、`--framework vite\|sveltekit`、`--ssr` 支持 SvelteKit 3 SSR + Form Actions）、22 套 `add block` 物料、infer（`--from-openapi`）、`mock`，以及文档站真实 `@svadmin/ui` `LiveUiSandbox` 与扩展 Storybook 覆盖 | ✅ `create-refine-app` + Refine CLI | ✅ `create-react-admin` |
| 状态与反馈 Hook | ✅ `useAdminFeedback()` 统一消息/通知/弹窗/配置，`useLoadingOvertime`、`useStepsForm`、`SchemaForm` `disabledWhen`/`requiredWhen`/`multiply`/`diff`/`avg` | ✅ `useLoadingOvertime` | ✅ |
| 组件定制 | ✅ `svadmin swizzle` | 社区 | ❌ |
| 代码与 Schema 推断 | ✅ `svadmin infer` | 社区 | ❌ |
| DevTools | ✅ Headless 诊断 + `DevTools` 组件 | ✅ Refine DevTools | ❌ |

### AI 与智能化

| 功能 | **svadmin** | **Refine** | **React Admin** |
|------|-----------|-----------|----------------|
| AI 聊天集成 | ✅ ChatProvider（流式 + 非流式） | 非 Core 包 | ❌ |
| 管理上下文注入 | ✅ ChatContext 自动注入当前资源/视图 | 需自行实现 | 需自行实现 |
| 工具调用 + 审批门控 | ✅ AgentProvider + AdminTool + `needsApproval` | 需自行实现 | 需自行实现 |
| 命令面板 AI 模式 | ✅ ⌘K 自然语言模式 | ❌ | ❌ |
| 字段推断 | ✅ 样本数据 + OpenAPI | ✅ 样本数据 | ❌ |
| Agent 友好脚手架 | ✅ CLI 生成 `AGENTS.md` | Core 未内置 | ❌ |
| MCP 数据网关 | ✅ `@svadmin/mcp` | Core 未内置 | ❌ |
| 厂商 AI 代码生成 | 非第一方产品 | 以厂商当前 AI 产品说明为准 | ❌ |

> **定位差异**：Refine 更适合需要多 UI 套件集成和最大第三方生态的 React
> 团队；svadmin 适合使用 Svelte 5、需要 headless 管理后台原语、第一方
> AutoTable/AutoForm、服务端低 JS 方案以及运行时 AI 的团队。AI 产品变化很快，
> 决策前请核实厂商当前能力。

## 后端一体化平台

Directus、Payload、Filament 不是 Headless 管理后台框架的替代品。它们把后端、
Schema、API 和管理界面打包在一起。需要整套栈时选它们；后端已经存在或必须
保持独立时选 svadmin。

| | **svadmin** | **Directus** | **Payload** | **Filament** |
|---|---|---|---|---|
| **类别** | Headless 管理后台框架 | 数据平台 + 管理后台 | 后端 / CMS + 管理后台 | PHP 管理面板 |
| **内置后端** | ❌ 自带后端 | ✅ | ✅ | ✅ Laravel |
| **前端技术栈** | Svelte 5 | 基于 Vue 的管理端 | React / Next.js | PHP / Livewire |
| **接入现有 API** | ✅ DataProvider 适配器 | 有限 | 有限 | 以 Eloquent 为主 |
| **适合场景** | 在现有后端上构建定制管理端 | 内容/数据平台团队 | Next.js 产品团队 | Laravel 团队 |

## 什么时候选 svadmin

- **你在使用 Svelte 5** — svadmin 提供面向 runes 的 headless 管理 API 和
  第一方 shadcn-svelte 组件。
- **你想要第一方表格和表单体验** — 内置 `AutoTable`、`AutoForm`、CRUD 页面、
  设置页和认证页。
- **你需要接入现有后端** — 24 个第一方数据提供器加 Refine 适配器，覆盖
  REST、GraphQL、数据库、搜索和存储。
- **你需要直连数据库** — `@svadmin/drizzle` 可跳过 API 层，支持 SQLite、
  PostgreSQL、MySQL 和 Cloudflare D1。
- **你需要服务端驱动或低 JS 方案** — `@svadmin/lite` 提供 SSR 优先页面和可选
  渐进增强。
- **你需要完整类型安全** — `ResourceTypeMap` + Elysia/Drizzle 推导。
- **你想在管理面板内集成 AI** — ChatProvider、AgentProvider、工具审批门控和
  MCP 网关都是独立包。

### 与 Arco Design / Arco Pro 的对齐方式

svadmin 将外部企业 UI 方案作为覆盖范围和交互行为的参考，不复制其运行时、
品牌视觉或组件命名。当前对齐重点是三条可复用工作流：

| Arco / Arco Pro 参考面 | svadmin 原生入口 | 对齐内容 | 明确不兼容 |
| --- | --- | --- | --- |
| `Table` / `ProTable` | `AutoTable` + `QueryFilter`（以及 `TreeTable` / `VirtualTable` / `GroupedTable`） | 独立 `request`/`fieldDefs`、汇总行 `summaryColumns`、树形展开 `childrenColumnName`、虚拟滚动 `virtual`、3 档密度、查询条/弹窗/`light`筛选、固定列、调宽/行拖拽、分组表头、`cellSpan`、单选、轮询、`actionRef`、导出 | 保持表格按能力拆分与 schema-first；不复制 React 风格混合 `Form.Item` 联动 |
| `Form` / `ProForm` | `AutoForm` + `JsonSchemaForm` + `FormDependency` + `DynamicFormList` | 垂直/水平/行内/只读态排版、跨字段校验、`convertValues` / `transformValues`、防竞态异步下拉联动、可拖拽列表与弹窗 Schema 表单、自动保存与未保存保护、全局 `ControlVariant` 与 `CheckboxGroup` / 本地 `AutoComplete` | 不提供 `Form.Item` 复合 API；校验由 schema 和表单契约负责 |
| `Layout` / `ProLayout` | `Layout`（含 `LayoutHeader`/`Sider`/`Content`/`Footer`）+ `LayoutKeepAliveViewport` + `OverflowList` + `PageContainer` + `ThemeSettingsDrawer` + `ProCardGroup` | `side`/`top`/`mix`/`split` 导航、`ErrorBoundary` 路由隔离、多标签 Keep-Alive 缓存、`useBreakpoint`、24 栅格卡片、`provideInitialState`/`createRequestClient`、15 语种与 `ar-EG`/`he-IL` RTL、22 套 CLI 模板（含 `--ssr`） | 不复制 ProLayout 的菜单数据结构和 Less 编译插件 |
| 页面模板 / Result / Exception | `@svadmin/ui` templates + `PagePattern` | 工作台、分析、详情、结果和 403/404/500 恢复路径 | 模板只负责组合壳，数据、权限和持久化由宿主负责 |

### 五个边界的直接入口

> **迁移先看这里：** 下面的能力都有 svadmin 原生入口，但不是 Arco
> React/Pro 的 API 兼容层。按“入口”接入，按“限制”分配宿主责任；不要把
> Arco 的调用形状直接替换过来。

| 领域 | svadmin 入口 | 已覆盖能力 | 明确限制 / 宿主责任 |
| --- | --- | --- | --- |
| 目录与分片上传 | SPA `FileUpload`（`directory`、`uploadChunk`、`listType="picture-circle"`）及 `@svadmin/lite` `LiteDirectoryUpload` | `webkitdirectory` / `directory` 目录选择、分片断点上传、多文件预览裁切与 Lite ZIP 降级 | 目录路径安全、对象存储鉴权、服务端安全校验与持久化仍由宿主负责 |
| 时区 / 业务日历 | `DateTimeInput`、`DateRangeInput`、`registerDateAdapter`；资源字段使用 `FieldRenderer.dateInput` | `timeZone`、`valueMode="instant"`、DST `disambiguation`、`disabledDate`、`presets` 与可插拔日期适配器 | 不内置工作日历、排班、递归规则或节假日引擎。业务规则由宿主提供，服务端必须按同一时区和规则重新校验 |
| Modal / Drawer / Dropdown | `Dialog`、`Sheet`、`DropdownMenu`；别名 `Modal`、`Drawer`、`Dropdown`；`<App>` + `useApp()` / `modalConfirm`、`DropdownButton` | 对话框、抽屉、级联子菜单、`DropdownButton` 及指令式 `modalConfirm` / `Modal.confirm` | 通过 `<App>` / `useApp()` 与独立 `modalConfirm` 隔离应用上下文，不做脱离上下文的全局单例 DOM 强注入 |
| `Form` / `FormItem` | 声明式 `Form` + `FormItem` + `FormList` + `useForm` + `useWatch`，以及 Schema 驱动 `AutoForm`、`JsonSchemaForm`、`BetaSchemaForm` | 声明式表单项校验、嵌套路径 `useWatch`、Schema 字段联动、条件显示、错误总览、自动保存与未保存保护 | 双轨分离：资源 CRUD 优先用 Schema 驱动 `AutoForm`，自定义表单用声明式 `Form`/`FormItem`；同一表单表面不混用两套状态宿主 |
| Portal / Trigger | 高层浮层组件、`<Trigger>` + `ConfigProvider.getPopupContainer` | 可配置浮层定位与挂载容器，回调可拿到触发器或锚点 | `PopupPortal`、`Dialog.Trigger` 等底层原语属于内部实现缝，不作为独立公共契约直接导入 |

这些入口保持 svadmin 原生 API，不新增兼容别名。需要扩展时优先使用
snippet、`PagePattern` 和公共 Props 类型，而不是复制另一套页面壳。

## 什么时候选 Refine

- **你在用 React** — Refine 的生态更成熟，专注 React。
- **你需要多套官方 UI 套件集成** — 支持 Ant Design、MUI、Mantine。
- **你需要最大的社区** — 更多第三方集成、教程和模板。

## 什么时候选 React Admin

- **你想要开箱即用的 Material UI 管理端** — 本对比中现成 UI 最完整。
- **你需要商业支持** — React Admin 有商业授权和支持选项。
- **你有复杂列表视图** — DataGrid 行内编辑、高级过滤。

## 什么时候不适合选 svadmin

- **团队只使用 React，并且需要官方多 UI 套件** — Refine 或 React Admin 上手
  更快。
- **今天就需要内置后端 + 管理界面** — Directus、Payload、Filament 覆盖该范围。
- **今天就需要稳定的 1.0 API 和长期支持合同** — svadmin 包仍处于 1.0 之前，
  请按团队风险偏好评估升级策略。
- **你需要大型插件市场** — Refine 的生态更大。

性能取决于路由、数据量和所选包。请用相同的功能集测量生产构建，不要只依赖
框架级结论。
