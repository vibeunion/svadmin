---
title: DevTools 与运行时诊断
description: Vite 开发中间件、独立 SSE 诊断服务器与 9 面板停靠式 DevTools 检查器
---

`@svadmin/devtools` 与 `@svadmin/ui` 的 `<DevTools>` 组件为 Vite 开发服务器、SvelteKit SSR 处理器与浏览器运行时提供自动脱敏的诊断闭环。

## 架构分层

- **`@svadmin/devtools-contract`** — 脱敏快照、诊断条目与事件契约（`createDevtoolsSnapshot`、`redactDevtoolsRecord`）。
- **`@svadmin/devtools`** — Headless 收集器（`createDevtoolsCollector`）、提供器/资源/路由诊断构建器（`buildProviderDiagnostics`、`buildResourceDiagnostics`、`buildAdminDiagnostics`）、自愈提示词与可视化写回补丁生成器。
- **`@svadmin/devtools/vite`** — Vite 开发中间件插件（`createDevtoolsVitePlugin` / `svadminDevtoolsVitePlugin`），自动挂载 `/__svadmin_devtools/snapshot` 与 `/__svadmin_devtools/events`（SSE）。
- **`@svadmin/devtools/server`** — 独立本地 Node HTTP + SSE 诊断服务器（`startDevtoolsServer`、`createDevtoolsHttpHandler`）。
- **`@svadmin/ui`** — `<DevTools />` / `<DevTools docked />` 9 面板检查器，内置 17 语种本地化与 RTL 适配。

## Vite 集成（`@svadmin/devtools/vite`）

由 `@svadmin/create` 生成的项目会在 `vite.config.ts` 中自动保护加载 `svadminDevtoolsVitePlugin`（仅在 `command === 'serve'` 时启用）：

```typescript
// vite.config.ts
import { defineConfig, type PluginOption } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

async function resolveDevtoolsPlugin(command: 'serve' | 'build'): Promise<PluginOption[]> {
  if (command !== 'serve' || process.env['SVADMIN_DEVTOOLS'] === 'false') {
    return [];
  }
  try {
    const { svadminDevtoolsVitePlugin } = await import('@svadmin/devtools/vite');
    return [svadminDevtoolsVitePlugin() as PluginOption];
  } catch {
    return [];
  }
}

export default defineConfig(async ({ command }) => ({
  plugins: [svelte(), ...(await resolveDevtoolsPlugin(command))],
}));
```

### 插件配置项

`createDevtoolsVitePlugin`（别名 `svadminDevtoolsVitePlugin`）支持以下参数：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `basePath` | `'/__svadmin_devtools'` | `/snapshot` 与 `/events` 端点挂载前缀。 |
| `collector` | `undefined` | 可选 `DevtoolsCollector` 实例，作为快照与事件默认来源。 |
| `snapshot` | `collector.snapshot()` | 自定义同步或异步快照提供函数。 |
| `subscribeEvents` | `collector.subscribe(...)` | 自定义 SSE `event: devtools` 订阅钩子。 |
| `token` | `undefined` | 可选 Bearer Token，开启后校验 `Authorization: Bearer <token>`。 |
| `heartbeatMs` | `15000` | SSE 心跳注释帧间隔（毫秒，设为 `0` 禁用）。 |

设置环境变量 `SVADMIN_DEVTOOLS=false` 即可在不修改 `vite.config.ts` 的前提下关闭中间件。

## 独立诊断服务器（`@svadmin/devtools/server`）

面向外部诊断进程、CLI 工具或本地调试器，可独立启动 HTTP + SSE 服务器：

```typescript
import { createDevtoolsCollector } from '@svadmin/devtools';
import { startDevtoolsServer } from '@svadmin/devtools/server';

const collector = createDevtoolsCollector({ source: 'backend' });

const server = await startDevtoolsServer({
  host: '127.0.0.1',
  port: 4318,
  token: process.env.DEVTOOLS_TOKEN,
  snapshot: () => collector.snapshot(),
  subscribeEvents: (listener) =>
    collector.subscribe((snap) => {
      const latest = snap.events.at(-1);
      if (latest) listener(latest);
    }),
});

console.info(`DevTools listening at ${server.url}`);
// GET ${server.url}/snapshot
// GET ${server.url}/events  (SSE: event: snapshot / event: devtools)
```

> **安全边界**：切勿将 `startDevtoolsServer` 或 `createDevtoolsHttpHandler` 暴露到生产公网。所有输出均经过 `redactDevtoolsRecord` 脱敏处理，敏感令牌与密钥字段不会序列化输出。

## 停靠式 `<DevTools>` 9 大诊断面板

`<AdminApp>` 会在开发环境下自动挂载 `<DevTools />`，也可在自定义工作区或 Storybook 中以 `<DevTools docked />` 停靠挂载：

```svelte
<script lang="ts">
  import { DevTools } from '@svadmin/ui';
</script>

<DevTools docked />
```

检查器内置 **9 个诊断面板** 与可视化元素拾取器：

| 面板 | Tab Key | 核心能力 |
|------|---------|----------|
| **状态（State）** | `state` | `DevToolsStatePanel` 实时查看 `initialState`、`useAccess()` 规则状态、资源 Schema/属性、Models、语言、主题及 SSE `/events` 推送流。 |
| **提供器（Providers）** | `providers` | 展示 `DataProvider` 资源绑定与框架级 Provider 能力矩阵（`auth`、`access-control`、`live`、`audit-log`、`ai`、`task`、`router`、`tenant`、`sso`）。 |
| **缓存（Cache）** | `cache` | 统计 TanStack Query 缓存数、失效记录、脱敏 Query Key v2 操作、过滤检索、依赖时间线与一键 `Refetch` 重放。 |
| **权限（Access）** | `access` | `DevToolsAccessPanel` 实时评估 `accessControlProvider.can()` 资源级 CRUD 权限，并提供角色/权限覆盖模拟器。 |
| **令牌（Tokens）** | `tokens` | `DevToolsTokenPanel` 查看当前语义化 CSS 变量、配色预设、亮暗色系与密度级别。 |
| **网络（Network）** | `network` | `DevToolsNetworkPanel` 记录拦截到的 `fetch` 请求、耗时与脱敏请求摘要。 |
| **路由（Route）** | `route` | `DevToolsRoutePanel` 展示当前路径、已注册资源路由、语言及事件计数。 |
| **推断器（Inferencer）** | `inferencer` | `InferencerPanel` 从运行时样本推断字段与资源 Schema 定义。 |
| **自愈诊断（Self-Healing）** | `selfhealing` | `DevToolsDiagnosticsPanel` 分类聚合运行时错误、角标计数并生成 AI 自愈修复提示词。 |

开启准星图标的 **Visual Inspector（可视化拾取器）** 后，点击任意带有 `data-svadmin-component` / `data-svadmin-resource` / `data-svadmin-field` 属性的组件即可生成标准 `[SVADMIN_WRITEBACK_PATCH]` 写回提示词，并可通过限域开发端点 `POST /__svadmin_devtools/writeback` 预览与安全写回本地源码。
