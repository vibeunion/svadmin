---
title: CLI 命令参考
description: "@svadmin/create 完整命令手册（init、mock、infer、add、surface、vibe、doctor、upgrade、migrate、swizzle、eject）"
---

`@svadmin/create`（通过 `bunx @svadmin/create` 或 `create-svadmin` 调用）覆盖项目全生命周期：脚手架初始化、OpenAPI 代码生成、本地 Mock 服务、22 套物料组装、生成式 Surface 画布反向固化、AI 蓝图、健康检查、升级迁移与组件源码弹射。

## 命令总览

| 命令 | 用途 | 默认是否写盘 |
|------|------|--------------|
| `init` | 初始化 Vite 或 SvelteKit 3 管理后台项目 | 是（新建目录） |
| `mock` | 启动本地 CRUD + 自定义路由 Mock API 服务 | 否（HTTP 服务） |
| `infer` | 从 REST / GraphQL / OpenAPI 推断资源、TypeBox Schema 与页面 | 否（需 `--write`） |
| `add` | 幂等添加 `resource`、`provider`、`auth` 与 22 套 `block` 页面物料 | 否（需 `--write`） |
| `surface` | 将 JSON `SurfaceSpec` 或 `surface-dsl` 编译固化为 Svelte 5 区块或 `blocks.v1.json` 清单 | 否（需 `--write`） |
| `vibe` | 查询客户参考工作区、架构边界与只读 MCP stdio 服务 | 否（`init` 需 `--write`） |
| `doctor` | 审计 `package.json`、锁文件、`svadmin.ai.json`、`svadmin.schema.json` 与 CSS 入口 | 否 |
| `upgrade` | 预览或执行脚手架依赖升级（写入前自动生成时间戳备份） | 否（需 `--write`） |
| `migrate` | 扫描并自动改写 v2 遗留导入、CSS 路径与废弃属性 | 否（需 `--write`） |
| `swizzle` | 生成单文件组件包装器或多文件完整源码弹射（`--eject`） | 否（需 `--write`） |
| `eject` | 将核心 `@svadmin/ui` 组件源码复制到 `src/components/svadmin` | 是 |
| `block` | 一级页面区块生命周期管理（`block add`、`block diff`、`block list`、`block pack`），支持三方冲突比对 | 否（`add`/`pack` 需 `--write`） |
| `theme` | 从品牌种子色 / W3C DTCG / Figma 变量编译双模 OKLCH 主题 CSS 或独立可发布主题包（`theme build`） | 是（写入指定输出路径） |
| `design-lint` | 静态设计系统合规门禁（拦截 Svelte 4 语法、硬编码色值、多入口旧 CSS 与单元格级观察器陷阱） | 否 |
| `setup-agent` | 从单源 AST 目录自动生成分层 AI 编码技能包（`SKILL.md` + 组件目录）与 IDE MCP 配置 | 否（需 `--write`） |

---

## `init`

支持交互式向导或命令行参数直接生成项目：

```bash
bunx @svadmin/create init my-admin --preset enterprise --framework sveltekit --ssr
```

| 参数 | 说明 |
|------|------|
| `--preset` | `supabase`、`rest`、`graphql`、`simple`、`pro`、`enterprise`、`minimal`、`lite` |
| `--framework` | `vite`（默认）或 `sveltekit` |
| `--ssr` | 启用 SvelteKit 3 SSR（`ssr = true`、`createSvelteKitHandle`、Form Actions） |
| `--data-provider` | 覆盖预设数据提供器（`simple-rest`、`supabase`、`graphql`、`rest`、`directus`、`drizzle`、`elysia`、`pocketbase`、`sanity`、`none` 等） |
| `--auth-provider` | 覆盖预设认证提供器（`mock`、`jwt`、`supabase`、`none`） |
| `--from-openapi` | 初始化时同步解析本地或远程 OpenAPI 3.0/3.1 规范并生成资源代码 |
| `--locale` | 初始界面语种（默认 `en`，支持 17 种内置语言） |
| `--registry` | 将自定义源写入 `.npmrc` 并透传至 `bun install` |
| `--no-install` | 跳过自动安装依赖 |

生成的项目会在 `vite.config.ts` 中默认挂载受保护的 `svadminMockVitePlugin` 与 `svadminDevtoolsVitePlugin`（`@svadmin/devtools/vite`）。

---

## `mock`

基于 `svadmin.schema.json`、OpenAPI 规范或自定义 `mock/*.ts` 路由启动本地开发 Mock 服务器：

```bash
bunx @svadmin/create mock --port 3100 --watch
```

- 提供标准 REST CRUD 接口，支持 `X-Total-Count`、分页、排序与筛选。
- 支持 Express 风格 `:id` 路径参数、`RegExp` 路由匹配、语义化 Faker 数据、可配置响应信封及 `--watch` 热重载。
- 也可通过 `@svadmin/create/vite-mock-plugin`（`svadminMockVitePlugin`）直接内嵌到 Vite 开发服务器中。

---

## `infer`

从 REST 样本、GraphQL SDL/内省或 OpenAPI 3.0/3.1 规范推断 `ResourceDefinition`、TypeBox Schema、Svelte 页面与类型化客户端：

```bash
bunx @svadmin/create infer --file ./openapi.yaml --out-dir src/resources --write
bunx @svadmin/create infer --url https://api.example.test/users --resource users --write
```

| 参数 | 说明 |
|------|------|
| `--file <path>` | 本地 JSON 样本、`.graphql` SDL 或 OpenAPI JSON/YAML 文件 |
| `--url <url>` | 远程 REST、GraphQL 或 OpenAPI 地址 |
| `--type <kind>` | 指定推断类型：`rest`、`graphql` 或 `openapi` |
| `--resource <name>` | 单资源推断时的目标资源名称 |
| `--out-dir <dir>` | 输出目录（默认 `src/resources`） |
| `--primary-key <key>` | 覆盖主键字段名（默认 `id`） |
| `--header <k:v>` | 请求远程 `--url` 时附加的 HTTP 请求头 |
| `--write` | 将生成计划写入磁盘（默认仅 dry-run 预览） |

---

## `add`

以幂等、可审计的方式向现有项目增量添加资源、提供器或页面物料：

```bash
bunx @svadmin/create add resource invoices --write
bunx @svadmin/create add provider supabase --write
bunx @svadmin/create add auth jwt --write
bunx @svadmin/create add block analysis --write
```

### 页面物料生命周期（`add block`）

`@svadmin/create` 内置 **22 套可安装物料**（**8 套核心物料**如 `dashboard`、`monitor`、`settings`、`approval` + **14 套 Pro 页面模板**如 `analysis`、`card-list`、`basic-list`、`search-list`、`basic-form`、`step-form`、`advanced-form`、`basic-detail`、`advanced-detail`、`workplace`、`account-center`、`user-settings`、`result`、`exception`）：

```bash
bunx @svadmin/create add block --list
bunx @svadmin/create add block analysis --json
bunx @svadmin/create add block analysis --upgrade --write
bunx @svadmin/create add block analysis --remove --write
```

所有已安装物料都会在 `svadmin.materials.json` 中记录 SHA-256 哈希，确保 `--upgrade` 与 `--remove` 不会静默覆盖本地修改过的文件。

---

## `vibe`

管理标准客户工作区蓝图与只读 Vibe MCP 服务：

```bash
bunx @svadmin/create vibe catalog --query 审批
bunx @svadmin/create vibe inspect approval
bunx @svadmin/create vibe init ./my-workspace --write
bunx @svadmin/create vibe mcp
```

- `vibe catalog` / `vibe inspect` — 检索并查看内置参考页面源码与架构边界。
- `vibe init` — 生成带架构边界守卫的客户工程（`check-architecture.mjs`、`AGENTS.md`、`DESIGN.md`）。
- `vibe mcp` — 启动 stdio MCP 服务器，暴露 `svadmin_vibe_search`、`svadmin_vibe_inspect` 与 `svadmin_vibe_preview` 三个只读工具。

---

## `doctor`、`upgrade` 与 `migrate`

### `doctor`

```bash
bunx @svadmin/create doctor [project-directory]
```

对照 `scaffold-manifest.json` 检查依赖漂移、多锁文件冲突、`svadmin.ai.json` / `svadmin.schema.json` 合法性、CSS 入口冲突与工作区包导出完整性。干净返回 `0`，存在可修复问题返回 `1`，输入非法返回 `2`。

### `upgrade`

```bash
bunx @svadmin/create upgrade [project-directory] --write
```

默认仅输出升级计划；携带 `--write` 时先创建 `package.json.svadmin-backup-<timestamp>` 备份，再更新依赖并保留用户自定义脚本与元数据。

### `migrate`

```bash
bunx @svadmin/create migrate [project-directory] --write
```

一键硬切升级至 Tailwind v4 CSS-first 单入口架构（自动重写 `@import "tailwindcss"; @import "@svadmin/ui/tailwind.css";`、在 `svelte()`/`sveltekit()` 前注入 `@tailwindcss/vite`、对齐 `tailwindcss` `4.3.5` 依赖、清理废弃 Tailwind v3 `postcss.config.*` 并反向还原全部 974 个 `svadmin-u-*` 历史哈希工具类），同时自动迁移 v2 遗留导入（`svadmin/core`、`@svadmin/ui/src/*`）、`createSvadminTheme` → `registerColorTheme`、`getRowKey=` → `primaryKey=`，并给出 TypeBox v1 与废弃别名建议。

---

## `surface`（别名 `compile-surface`）

将生成式工作台产出的单份或多份 JSON `SurfaceSpec`（`.surface.json`）与行级流式 `surface-dsl`（`.dsl` / `.surface`）源码反向编译为可纳入 Git 治理的标准 Svelte 5 Runes (`.svelte`) 页面区块，支持传入 `--dir <dir>`（或直接传入目录路径）批量合成多区块 `blocks.v1.json` 团队物料注册表，并自动对接 `svadmin.materials.json` SHA-256 账本与五态 `--diff` 预览：

```bash
bunx @svadmin/create surface ./specs/revenue.surface.json --block-name revenue-cockpit --write
bunx @svadmin/create surface ./specs/triage.dsl --params ./specs/triage.params.json --out src/pages/Triage.svelte --write
bunx @svadmin/create surface --dir ./specs --registry-name team-surfaces --export-manifest ./registry/blocks.v1.json
bunx @svadmin/create surface --dir ./specs --write
bunx @svadmin/create surface ./specs/revenue.surface.json --block-name revenue-cockpit --diff
```

在 `--dir` 批量目录模式下，CLI 会按 POSIX 相对路径字典序递归扫描所有 `.dsl`、`.surface` 与 `.surface.json`，自动加载同目录下的伴随 `<stem>.policy.json` 与 `<stem>.params.json`（显式传入全局 `--policy` 或 `--params` 时优先使用全局配置），并对重复 `blockName` slug 或任一文件的 RBAC 越权执行原子级 Fail-Closed 拦截。

| 参数 | 说明 |
|------|------|
| `--dir <dir>` | 批量递归扫描目录内的 `.dsl` / `.surface` / `.surface.json`（也可直接将目录作为位置参数传入） |
| `--no-recursive` | 批量目录模式下仅扫描顶层目录，不递归进入子目录 |
| `--format <auto\|json\|dsl>` | 指定输入格式（默认根据扩展名与首字符自动识别） |
| `--policy <policy.json>` | 全局严格 RBAC `SurfacePolicy` 白名单（未传时自动读取伴随 `<stem>.policy.json`） |
| `--params <params.json>` | 全局 `SurfaceParamBindingsSpec`（未传时自动读取伴随 `<stem>.params.json` 生成 `$state` 筛选栏） |
| `--block-name <slug>` | 单文件模式下的目标区块标识（写入 `src/features/<slug>/<Component>.svelte`） |
| `--component-name <Name>` | 单文件模式下覆盖生成的 PascalCase Svelte 5 组件名 |
| `--out <file.svelte>` | 单文件独立输出模式（不改写 `svadmin.materials.json`） |
| `--registry-name <name>` | 自定义导出的 `svadmin-block-registry/v1` 清单 `name` 字段 |
| `--export-manifest [file]` | 导出单区块或多区块合并的 `svadmin-block-registry/v1` JSON 团队注册表 |
| `--diff` | 对比单区块或整批区块与本地已二次修改文件的五态 Unified LCS 补丁 |
| `--write` / `--upgrade` / `--remove` | 应用单区块或整批写入、升级与安全移除操作（默认仅 dry-run 预览） |
| `--json` | 输出供 CI 与 AI Agent 消费的结构化 JSON 计划 |

---

## `swizzle` 与 `eject`

包装模式与 `--eject` 多文件源码弹射详解请参阅 [组件弹射 (Swizzle)](/zh-cn/guides/swizzle/)：

```bash
bunx @svadmin/create swizzle --list
bunx @svadmin/create swizzle AutoTable --write
bunx @svadmin/create swizzle BetaSchemaForm --eject --write
bunx @svadmin/create eject AutoTable AutoForm
```

### 远端 HTTPS 物料注册表、拓扑依赖解析与 Unified Diff 补丁预览

`create-svadmin add block` 支持通过 HTTPS URL 加载 `svadmin-block-registry/v1` 清单并执行 SRI / SHA-256 完整性校验（`--registry-sha256`），自动按拓扑顺序安装 `requires` 中声明的 `block:<name>` 前置区块，以及通过 `--diff` 预览本地已修改文件与注册表新版本的 Unified Diff 差异：

```bash
npx @svadmin/create add block ops-cockpit \
  --block-registry https://materials.example.internal/registry.json \
  --registry-sha256 sha256-<base64-or-64-hex> \
  --diff
```

---

## `block`、`theme build`、`design-lint` 与 `setup-agent`

面向主题工程化与 AI 协同治理的一级子命令：

```bash
# 1. 拉取页面区块源码或执行三方本地变更差异比对
bunx @svadmin/create block list
bunx @svadmin/create block add search-table --write
bunx @svadmin/create block diff search-table --json

# 2. 从种子色编译亮/暗双模 OKLCH 主题 CSS 或可发布主题包
bunx @svadmin/create theme build --seed "#165DFF" --out src/styles/brand-theme.css

# 3. 在 CI 或提交钩子中运行静态设计系统与 Svelte 5 Runes 合规检查
bunx @svadmin/create design-lint src/features --strict

# 4. 生成面向 Claude Code / Cursor / VS Code / Codex 的分层技能包与 MCP 配置
bunx @svadmin/create setup-agent --target all --mode both --write
bunx @svadmin/create setup-agent --target default --check
```
