# SVAdmin 下一代架构（v2）：五大支柱与双路线原生桌面编译

本文档记录 `svadmin` 面向多端运行时（Web、GPUI 混合渲染与纯 Rust GPUI AOT）及 AI Agent 协同开发的五大核心架构支柱。

## 支柱 1：Zero-DOM / Zero-IO 微内核（`@svadmin/core/kernel`）

- [`packages/core/src/kernel.ts`](../../packages/core/src/kernel.ts)：纯 TypeScript 契约与核心工具出口，严格满足 `tsconfig.strict.json`（`"types": []`），不传递引入 DOM、Node I/O、`@tanstack/svelte-query`、`jspdf`、`postcss`、`idb` 或 `graphql`。
- [`packages/core/src/kernel.svelte.ts`](../../packages/core/src/kernel.svelte.ts)：基于 Svelte 5 Runes 的轻量上下文与资源作用域绑定，仅重导出 `./kernel` 与最小响应式上下文原语。
- [`packages/core/src/resource-contract.ts`](../../packages/core/src/resource-contract.ts)：新增 `inspectContractFields(contract, action)`，将封闭 TypeBox 契约投影为渲染器无关的字段元数据（`key`、`kind`、`required`、`nullable`、`enumValues`）。
- 体积预算：在 [`scripts/check-entrypoint-budgets.ts`](../../scripts/check-entrypoint-budgets.ts) 中锁定 `@svadmin/core/kernel` gzip 上限（`38000 B`，含 `typebox` 约 `22 KB`、自身微内核代码约 `11.7 KB`）。

## 支柱 2：GPUI 原生桌面目标深化（路线 A，`@svadmin/gpui`）

- `@svadmin/gpui` 已全面切换至 `@svadmin/core/kernel` 与 `@svadmin/core/kernel-svelte`，摆脱 Web 侧重型依赖图。
- 可选 `peerDependencies` 约束：`gpuix-svelte >= 0.6.0` 保持 `optional: true`，避免强制拉入捆绑的 `svelte` 或含 `any` 的 `@gpuix/native` 类型。
- 新增 [`packages/gpui/src/components/GpuiSurfaceRenderer.svelte`](../../packages/gpui/src/components/GpuiSurfaceRenderer.svelte) 与结构兼容类型 [`packages/gpui/src/surface-types.ts`](../../packages/gpui/src/surface-types.ts)，可在零 `@svadmin/surface` 硬依赖的前提下渲染 `metric`、`data-table`/`resource-table`、`key-value`/`resource-detail`、`callout`/`text` 与 `stack-container`。
- 对齐规范化 `binding.pointer` 语义：`resource-list` 支持 `/items`、`/total`（并兼容 `/data`），`resource-one` 支持省略/空指针及 `/<field>`；列表列定义同时兼容 `key` 与 `field`。
- 生产启动参数：`buildGpuiLaunchArgs({ mode: 'production' })` 仅在开发模式下注入 `--conditions development`。

## 支柱 3：Command-First 与流式 / Local-First 同步原语

- [`packages/core/src/domain-action.ts`](../../packages/core/src/domain-action.ts)：提供 `defineDomainAction`、`executeDomainAction`、`createInMemoryIdempotencyStore` 与纯 TS 64-bit FNV-1a 摘要 `computeCanonicalJsonDigest`（非密码学指纹，用于确定性缓存/审批工单匹配），支持干跑模式（`mode: 'dry-run'`）、人工审批门（`pending_approval` + `ticketId`/`inputDigest` 校验）、受 `def.idempotent` 门控的幂等重放与 `409 IDEMPOTENCY_CONFLICT`、乐观更新回滚以及脱敏诊断输出 `safeCommandDiagnostic`。
- [`packages/core/src/sync-stream.ts`](../../packages/core/src/sync-stream.ts)：提供 `streamList`（优先透传 `provider.streamList`，否则基于 `getList` 分页流式拉取，支持 `AbortSignal` 与 `maxRecords`）与 `createLocalFirstSyncEngine` + `createMemorySyncStorage`（本地查询、乐观写入 + outbox 队列、`pull` 保留脏记录 ID、FIFO `push` 支持并发入队合并、临时 ID 重映射、`server-wins` / `client-wins` / 自定义冲突策略与失败回滚）。

## 支柱 4 & 路线 B：多目标 Surface IR 编译器、CLI 与确定性 AST 回写

通过共享 SHA-256 模块 [`packages/surface/src/codegen-hash.ts`](../../packages/surface/src/codegen-hash.ts) 消除重复与循环依赖，保持 `@svadmin/surface` 对 `@svadmin/core >=0.82.0 <0.97.0` 的向后兼容性：

1. **路线 A（`gpui-svelte`）**：[`packages/surface/src/codegen-gpui.ts`](../../packages/surface/src/codegen-gpui.ts) 将 `SurfaceSpec` 编译为 GPUI 兼容的 Svelte 5 组件（纯 Flexbox、`var(--sv-gpui-*)`、完整边框声明、受控 `readGpuiInputValue` 输入，零 `bind:value` / `<table>` / `<select>` / Tailwind）。
2. **路线 B（`rust-gpui`）**：[`packages/surface/src/codegen-rust-gpui.ts`](../../packages/surface/src/codegen-rust-gpui.ts) 面向通过白名单与策略校验的封闭 `SurfaceSpec` IR（调用方需先执行 `validateSurfaceSpec`，或向 `compilePatchedSurface` 同时传入 `catalog` 与 `policy`），确定性生成零 JS 运行时的 **Rust Edition 2024** GPUI crate 骨架（`Cargo.toml`、`src/surface_view.rs`、`src/main.rs`），完成 Rust 关键字转义（`r#...` / `*_field`）、唯一标识符去重、严格字符串/TOML 转义、强类型记录结构体与纯 Rust `eval_visibility_*` 辅助函数。
   - **验证边界说明**：CI 与当前环境通过 `rustfmt --edition 2024 --emit stdout` 对生成的 `.rs` 文件执行严格 Rust Edition 2024 语法校验，未从 crates.io 下载或编译外部 `gpui = "0.3"` crate。
3. **IR 回写补丁与 CLI**：[`packages/surface/src/surface-writeback.ts`](../../packages/surface/src/surface-writeback.ts) 提供不可变 `applySurfaceWritebackPatch`，[`packages/surface/src/codegen.ts`](../../packages/surface/src/codegen.ts) 提供 `compilePatchedSurface`（支持 `catalog` + `policy` 的 Fail-Closed 再校验）。[`@svadmin/create`](../../packages/create-svadmin/src/surface-command.ts) 新增 `--target <svelte|gpui-svelte|rust-gpui>` 与 `--patch <patch.json>`。
4. **MCP 确定性 AST 回写**：[`packages/mcp/src/ast-writeback.ts`](../../packages/mcp/src/ast-writeback.ts) 基于 `acorn` 字符偏移对资源定义执行可逆回写（`updatePageSize`、`updateColumnTitle`、`toggleColumnVisibility`、`updateField`、`reorderColumns`），并支持 `svadmin_generateResource` 的 `target: 'web' | 'gpui'` 选项（保持 MCP 工具总数 12 / 只读模式 9 不变）。

## 支柱 5：四层 Monorepo 包依赖治理

- [`scripts/workspace-tiers.json`](../../scripts/workspace-tiers.json) 对全部 49 个工作区包进行 1-to-1 分层定义：
  - `tier-0-kernel`（5）：`@svadmin/core`、`@svadmin/app`、`@svadmin/devtools-contract`、`@svadmin/devtools`、`@svadmin/mcp` — 仅依赖 `tier-0-kernel`。
  - `tier-1-targets`（8）：`@svadmin/ui`、`@svadmin/ui-enterprise`、`@svadmin/surface`、`@svadmin/lite`、`@svadmin/gpui`、`@svadmin/sveltekit`、`@svadmin/ai-elements`、`@svadmin/create` — 可依赖 `tier-0-kernel` / `tier-1-targets` / `tier-2-capabilities`。
  - `tier-2-capabilities`（8）：`@svadmin/auth-utils`、`@svadmin/charts`、`@svadmin/dock`、`@svadmin/editor`、`@svadmin/flow`、`@svadmin/sso`、`@svadmin/storage`、`@svadmin/webhooks` — 可依赖 `tier-0-kernel` / `tier-2-capabilities`。
  - `tier-3-providers`（28）：所有后端数据、鉴权、检索、实时流与存储适配器 — 可依赖 `tier-0-kernel` / `tier-2-capabilities` / `tier-3-providers`，严禁反向依赖 `tier-1-targets`。
- [`scripts/check-workspace-tiers.ts`](../../scripts/check-workspace-tiers.ts) 校验覆盖率、重复项、幽灵条目与运行时依赖方向，并已接入 [`scripts/check-architecture.ts`](../../scripts/check-architecture.ts)。
