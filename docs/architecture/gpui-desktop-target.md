# GPUI 原生桌面渲染靶点（路线 A：`@svadmin/gpui`）

本文档说明 SVAdmin **路线 A** 的架构设计与工程边界：**保留 Svelte 5 Runes 与 `@svadmin/core` 生态，通过 `gpuix-svelte` 将管理工作台直接渲染到 Zed GPUI 原生 GPU 窗口**，同时保持与浏览器预览及 Linux 无头 CI 的跨端兼容性。

## 为什么选择路线 A 而不是通用 `.svelte -> .rs` AOT

1. **生态与契约复用**：直接复用 `@svadmin/core` 的 `defineAdminConfig`、`ResourceContract`（TypeBox）、`DataProvider` 与 60+ 响应式能力，无需重写业务逻辑或放弃 npm 生态。
2. **极低反馈延迟**：开发期支持 `gpuix-svelte` 进程内热重载（毫秒至百毫秒级），避免每次样式调整都触发 Rust/wgpu 全量重编译。
3. **跨端单源**：组件遵循 GPUI/DOM 共同子集（Flexbox、`var(--sv-gpui-*)`、受控 `value` + `oninput`、无 `<table>`/`<select>`/`bind:value`），可在 GPUI 桌面窗口与 Vite/Vitest DOM 环境中运行同一套组件。

## 三层架构

```text
@svadmin/core (契约与 Provider)
  └─ defineAdminConfig / ResourceDefinition / ResourceContract / DataProvider
       ↓
@svadmin/gpui/headless (零 DOM 状态机与桥接层)
  ├─ theme.ts              语义 Token（light/dark + 强调色预设）与 set_css_vars 转换
  ├─ field-utils.ts        字段投影（兼容纯 ResourceContract）、格式化、类型转换与校验
  ├─ workbench.svelte.ts   Svelte 5 Runes 工作台状态机（导航/搜索/排序/分页/表单/命令面板/并发竞态保护）
  └─ bridge.ts             可选 peer gpuix-svelte 动态桥接、DOM 回退与启动参数生成
       ↓
@svadmin/gpui (跨端 Svelte 5 视图层)
  ├─ GpuiAdminApp.svelte       顶层桌面壳（提供 AdminContext、快捷键、主题同步、状态栏）
  ├─ GpuiAutoTable.svelte      Flexbox 数据表（排序/搜索/多选批删/分页/cell 与 rowActions 插槽）
  ├─ GpuiAutoForm.svelte       受控表单（开关/枚举按钮组/多行文本/校验回显/field 插槽）
  ├─ GpuiShowPanel.svelte      只读记录详情面板
  └─ GpuiCommandPalette.svelte 命令面板（⌘K / Ctrl+K，支持键盘导航）
```

## 依赖隔离策略

`gpuix-svelte` 在 `packages/gpui/package.json` 中声明为 **可选 `peerDependencies`**：

- `gpuix-svelte@0.6.0` 的 tarball 内置了一份 `svelte` 快照并声明 `engines.node >= 24.0.0`，且 `@gpuix/native` 的类型声明含有 `any`。
- 若将其放入主仓 `dependencies`/`devDependencies`，会影响主仓 `tsconfig.json`（`skipLibCheck: false`）与 Node 22 环境下的包打包检查。
- 业务桌面工程按需执行 `bun add @svadmin/core @svadmin/gpui gpuix-svelte svelte`，`bridge.ts` 会在运行时通过动态 `import` 自动接管原生能力。

## 启动原生桌面应用

```bash
bunx gpuix-svelte --bun main.ts
# 或使用 Node 24+
npx gpuix-svelte main.ts
```

需要编程式生成启动命令时，可使用 `buildGpuiLaunchArgs({ entry: 'main.ts', runtime: 'bun' })`，输出包含 `--conditions svelte-custom-renderer --conditions custom-renderer --conditions development` 与 `--preload gpuix-svelte/plugin`（或 Node 的 `--import gpuix-svelte/register`）。

## Linux 无头 CI 验证（`@svadmin/gpui/testing`）

由于 `@gpuix/native` 的 `TestGpuixRenderer` 仅在 macOS（Metal）与 Windows（DirectX）可用，`@svadmin/gpui/testing` 提供了纯 TypeScript 实现的 **`createMemoryGpuiSink()`**：

- 完整实现 GPUI 批量 JSON Mutation Tuple 协议（`createElement`、`destroyElement`、`appendChild`、`insertBefore`、`setStyle`、`setText`、`setEventListener`、`setRoot`、`setKeyboardFocusDim`、`setCustomProp`）。
- 支持配合上游 `gpuix-svelte/renderer` 的 `set_native(sink)` 在 Linux CI 中验证真实渲染管线吐出的批处理指令与最终节点树（`dumpSinkText`、`findSinkNodesByProp`、`serializeSinkTree`）。
- **边界说明**：在 `gpuix-svelte@0.6.0` 中，FFI `setCustomProp` 仅携带原生自定义属性（如 `value`、`placeholder`、`src`）；任意 `data-svadmin-*` 标记保留在 JS `ShadowNode.attrs` 与 DOM 渲染节点上，不会自动通过 `setCustomProp` 下发至原生 Sink。此外，直接调用底层 `renderer` API 时应使用 `createTextNode`（而非 `createText`）。
