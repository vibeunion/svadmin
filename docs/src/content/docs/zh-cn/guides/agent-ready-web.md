---
title: Agent-Ready Web 与 WebMCP 协议
description: "@svadmin/core 与 @svadmin/ui 中的 /llms.txt 自动发现、W3C document.modelContext 原生签名兼容、跨 iframe 只读 postMessage 桥接及二次确认安全门禁"
---

SVAdmin 将浏览器端 AI Agent 视为与人类操作员并列的一等结构化交互端。通过直接从 `ResourceDefinition` 资源契约投影出**站点级发现清单**与**页面内实时 WebMCP 工具**（100% 兼容 W3C / Chrome 150–156 `document.modelContext` 规范），Agent 无需盲猜 DOM 选择器、反复点击筛选下拉框或依赖高延迟视觉截图即可精准操控后台。

## 三层渐进式 Agent 交互架构

| 层级 | 协议面 | 解决的问题 |
| --- | --- | --- |
| **第一层 — 页面实时工具** | `document.modelContext`（W3C WebMCP）与 `window.__SVADMIN_AGENT__` | 零点击读取表格净化数据、结构化过滤跳页、批量勾选行、安全预填表单草稿（`fill`）、跨子帧只读上下文读取以及受控确认提交（`submit`）。 |
| **第二层 — 站点与路由发现** | `/llms.txt` 与 `/.well-known/model-context.json` | 暴露当前可达资源、可筛选/可搜索字段、标准列表 URL 查询参数约定（`?page=1&pageSize=20&sort=<field>&order=asc\|desc&q=<keyword>&<field>=<value>`）以及静态工具 Schema。 |
| **第三层 — 语义化 DOM 锚点** | `data-svadmin-component`、`data-svadmin-resource` 与无障碍树 | 当在纯无障碍快照模式下兜底操作时，提供稳定的组件级与字段级语义定位属性。 |

## 原生 W3C `document.modelContext` 方法签名兼容

`@svadmin/core/webmcp` 与官方 `webmcp-types`、`@w3c/webmcp-polyfill` 及 Chrome 150–156 命令式 API 保持 100% 签名兼容，同时在未启用原生 WebMCP 的浏览器中自动安装标准垫片与 `window.__SVADMIN_AGENT__` 统一桥接对象：

- **唯一标准挂载点（`EventTarget`）**：仅暴露 `document.modelContext`（已彻底移除 Chromium 150 废弃的 `navigator.modelContext`、`unregisterTool()`、`provideContext()` 与 `clearContext()`）。工具注册与销毁时自动在 `document.modelContext` 上派发标准 `"toolchange"` 事件。
- **`registerTool(tool, { signal, exposedTo }): Promise<void>`**：通过 `AbortSignal` 声明式注销工具；`exposedTo` 中的所有 Origin 均经过 `isPotentiallyTrustworthyOrigin()` 强校验（仅允许规范化 HTTPS 或 `localhost` / 本地回环源，传入通配符 `*` 或明文非回环 HTTP 源会立即拒绝并抛出 `SecurityError`）。
- **`getTools({ fromOrigins }): Promise<RegisteredTool[]>`**：返回深拷贝隔离 `inputSchema` 的工具描述符数组。跨源子帧工具发现遵循**双向显式握手（Two-Way Opt-In）**：提供方子页面通过 `exposedTo` 授权宿主源，消费方宿主通过 `fromOrigins` 显式请求子页面源。
- **`executeTool(tool, inputObject, { signal }): Promise<string>`**：支持传入 `RegisteredTool` 描述符或工具名以及可 JSON 序列化的普通对象，向 `execute(inputObject, { signal })` 注入单次调用级 `AbortSignal`，并返回 `JSON.stringify` 序列化后的执行结果字符串。
- **官方四项安全注解统一**：完整支持 `readOnlyHint`、`consequentialHint`（Chrome 154+ 高风险/不可逆操作确认信号）、`untrustedContentHint`（第三方或用户输入防间接注入信号）与 `debugging`（Chrome 156+ 仅开发者调试工具标记）。鉴于浏览器端 `consequentialHint` 仅为提示信号而非强制阻断，SVAdmin 运行时对所有写操作与高风险工具继续强制执行 `userConfirmed` 协议级二次确认拦截。

```ts
import { getSvadminAgentBridge } from '@svadmin/core/webmcp';

// Ensure document.modelContext and window.__SVADMIN_AGENT__ are installed
const bridge = getSvadminAgentBridge();
const lifecycle = new AbortController();

document.modelContext.addEventListener('toolchange', () => {
  // Re-index active page tools whenever components mount or unmount
});

await document.modelContext.registerTool(
  {
    name: 'case_summary_inspect',
    description: 'Read sanitized metadata for the active case workspace.',
    inputSchema: {
      type: 'object',
      properties: {
        includeTimeline: { type: 'boolean', description: 'Include recent milestone timestamps' },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      consequentialHint: false,
      untrustedContentHint: false,
      debugging: false,
    },
    execute: async (input, { signal }) => {
      signal.throwIfAborted();
      return {
        caseNo: 'CASE-2026-042',
        includeTimeline: Boolean(input.includeTimeline),
      };
    },
  },
  {
    signal: lifecycle.signal,
    exposedTo: [window.location.origin],
  },
);

// Discover same-origin + explicitly authorized cross-origin tools
const tools = await document.modelContext.getTools({
  fromOrigins: [window.location.origin],
});

// Execute a discovered tool with a per-call timeout signal
const rawJson = await document.modelContext.executeTool(
  tools[0]!,
  { includeTimeline: true },
  { signal: AbortSignal.timeout(3_000) },
);
const result = JSON.parse(rawJson);

// Unregister cleanly on component teardown
lifecycle.abort();
void bridge;
void result;
```

## 自动生成 `/llms.txt` 与 `model-context.json`

### Vite 构建与开发期插件

在 SPA 或静态构建项目中，使用 `@svadmin/sveltekit/server` 提供的 `svadminAgentDiscoveryVitePlugin`，即可在 `vite dev` 期间实时响应并在 `vite build` 阶段自动输出 `llms.txt` 与 `.well-known/model-context.json`：

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svadminAgentDiscoveryVitePlugin } from '@svadmin/sveltekit/server';
import { resources } from './src/resources';

export default defineConfig({
  plugins: [
    svelte(),
    svadminAgentDiscoveryVitePlugin({
      name: 'Operations Console',
      openapiPath: '/api/openapi.json',
      resources,
    }),
  ],
});
```

### SvelteKit 按请求权限动态裁剪

对于多角色权限隔离系统，可在 [SvelteKit](/zh-cn/providers/sveltekit/) 服务端路由中挂载 `createLlmsTxtHandler` 与 `createModelContextManifestHandler`，按当前登录身份的权限快照动态裁剪可见资源与路由（自动附带 `Cache-Control: private, no-cache` 与 `Vary: Authorization, Cookie`）：

```ts
// src/routes/llms.txt/+server.ts
import { createLlmsTxtHandler } from '@svadmin/sveltekit/server';
import { resources } from '$lib/resources';

export const GET = createLlmsTxtHandler(({ locals }) => ({
  name: 'Operations Console',
  resources,
  allowedResources: locals.actor?.allowedResources ?? [],
  canAccessPermission: (perm) => Boolean(locals.actor?.permissions.includes(perm)),
}));
```

## `AutoTable` 与 `AutoForm` 零配置实时工具

`@svadmin/ui` 中的每一个 `AutoTable` 与 `AutoForm` 实例在挂载时都会自动向 `document.modelContext` 与 `window.__SVADMIN_AGENT__` 注册作用域工具，并在组件卸载时通过 `AbortController` 自动销毁：

- **`AutoTable` 自动工具集**：
  - `svadmin_table_<resource>_inspect`（`readOnlyHint: true`）：返回经字段白名单净化后的当前页数据行、总条数、激活筛选条件、分页状态与已选行主键。
  - `svadmin_table_<resource>_filter`（`readOnlyHint: true`）：通过结构化参数直接写入关键字搜索 `q`、字段精确过滤与页码跳转。
  - `svadmin_table_<resource>_select`（`requiresConfirmation: false`）：编程式选中或清空目标主键行，不直接触发批量变更。
- **`AutoForm` 自动工具集（分离草稿预填与入库提交）**：
  - `svadmin_form_<resource>_inspect`（`readOnlyHint: true`）：读取表单当前模式、可编辑字段定义、草稿值及校验错误。
  - `svadmin_form_<resource>_fill`（`requiresConfirmation: false`）：仅预填可编辑草稿字段而不提交后端，方便用户在界面上直观核对。
  - `svadmin_form_<resource>_reset`（`requiresConfirmation: false`）：将未保存修改重置回初始基线。
  - `svadmin_form_<resource>_submit`（`requiresConfirmation: true`、`consequentialHint: true`）：正式提交表单。未显式传入 `{ userConfirmed: true }` 时会被运行时门禁直接拦截。

## 自定义工作台逃生舱（`useAgentTool`）

对于超出标准 CRUD 的自定义业务工作台，可在 Svelte 5 组件中使用 `@svadmin/core/agent-tool` 的 `useAgentTool`（同时支持原始 `WebMcpToolDefinition` 与带 TypeBox 运行时校验的 `defineAdminTool`）：

```svelte
<script lang="ts">
  import { Type } from 'typebox';
  import { defineAdminTool } from '@svadmin/core/admin-tool';
  import { useAgentTool } from '@svadmin/core/agent-tool';

  let activeStage = $state<'intake' | 'review'>('intake');

  const switchStageTool = defineAdminTool({
    name: 'workbench_switch_stage',
    description: 'Switch the active review workbench stage',
    parameters: Type.Object({
      stage: Type.Union([Type.Literal('intake'), Type.Literal('review')]),
    }),
    readOnly: true,
    execute: async ({ stage }) => {
      activeStage = stage;
      return { success: true, data: { activeStage } };
    },
  });

  useAgentTool(switchStageTool, { resource: 'reviews', component: 'ReviewWorkbench' });
</script>
```

## 跨 `<iframe>` 内嵌协同只读 `postMessage` 桥接模式

企业工作台常在侧边抽屉中通过跨源 `<iframe>` 内嵌即时协同会话或配套子应用。在浏览器原生跨帧 `allow="tools"` 尚未在所有终端默认开启前，可结合 `exposedTo` / `fromOrigins` 构建**严格只读的 `postMessage` WebMCP 代理桥**：

1. **双向精确 Origin 与 `contentWindow` 绑定**：严禁向 `postMessage` 传入 `'*'`。子帧必须校验 `event.origin` 属于受信宿主白名单，宿主必须同时校验 `event.origin === expectedGuestOrigin` 与 `event.source === iframeEl.contentWindow`。
2. **双端强制只读门禁（Read-Only Hard Gate）**：在子帧导出清单、子帧执行入口与宿主代理注册入口同时强制要求 `readOnlyHint === true && !consequentialHint && !destructiveHint && !requiresConfirmation`，严禁任何发消息、撤回或修改数据的写工具跨越 `<iframe>` 边界。
3. **当前业务单据隔离、凭据脱敏与生命周期即时吊销**：子帧工具必须校验当前激活会话与宿主正在查看的业务主键一致（若停留在私聊或其他单据房间则返回空列表），对消息与卡片文本标记 `untrustedContentHint: true` 并脱敏 JWT / `Bearer` 令牌；当抽屉触发重新认证、重连、退出登录或卸载时，宿主立即通过 `AbortController.abort()` 注销全部代理工具并中止在途请求。

### 子页面 `<iframe>` 只读响应端

```ts
import {
  getSvadminAgentBridge,
  isPotentiallyTrustworthyOrigin,
  type WebMcpToolDescriptor,
} from '@svadmin/core/webmcp';

const TOKEN_PATTERN = /(?:eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}|Bearer\s+[A-Za-z0-9._~+/-]{12,})/g;

function sanitizeUntrustedText(text: string, maxChars = 320): string {
  const clean = text.replace(TOKEN_PATTERN, '[REDACTED_TOKEN]').trim();
  return clean.length > maxChars ? `${clean.slice(0, maxChars)}…` : clean;
}

function isStrictReadOnly(tool: WebMcpToolDescriptor): boolean {
  const a = tool.annotations;
  return a.readOnlyHint === true && !a.consequentialHint && !a.destructiveHint && !a.requiresConfirmation;
}

export function mountGuestReadOnlyBridge(config: {
  allowedHostOrigins: readonly string[];
  getActiveRecordId: () => string | null;
  getRoomRecordId: () => string | null;
  getMessages: () => ReadonlyArray<{ id: string; sender: string; body: string; ts: number }>;
}) {
  const bridge = getSvadminAgentBridge();
  const controller = new AbortController();
  const trustedHosts = config.allowedHostOrigins.filter(isPotentiallyTrustworthyOrigin);

  bridge.registerTool(
    {
      name: 'collab_recent_messages_read',
      description: 'Read recent sanitized messages scoped to the active host record.',
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'number', description: 'Maximum messages to return (1 to 30)', minimum: 1, maximum: 30 },
        },
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
        untrustedContentHint: true,
        destructiveHint: false,
        idempotentHint: true,
        requiresConfirmation: false,
      },
      execute: (input) => {
        const activeId = config.getActiveRecordId();
        if (!activeId || config.getRoomRecordId() !== activeId) {
          return { recordId: activeId, ready: false, messages: [] };
        }
        const limit = Math.min(30, Math.max(1, Number(input.limit ?? 15)));
        return {
          recordId: activeId,
          ready: true,
          untrustedContent: true,
          messages: config.getMessages().slice(-limit).map((m) => ({
            id: m.id,
            sender: sanitizeUntrustedText(m.sender, 80),
            body: sanitizeUntrustedText(m.body, 320),
            ts: m.ts,
          })),
        };
      },
    },
    { signal: controller.signal, exposedTo: trustedHosts },
  );

  const onMessage = async (event: MessageEvent) => {
    if (!trustedHosts.includes(event.origin) || typeof event.data !== 'object' || !event.data) return;
    const msg = event.data as Record<string, unknown>;

    if (msg.type === 'svadmin:webmcp-discover') {
      const tools = bridge.listTools().filter(isStrictReadOnly);
      window.parent.postMessage(
        { type: 'svadmin:webmcp-tools', requestId: msg.requestId ?? null, tools },
        event.origin,
      );
      return;
    }

    if (msg.type === 'svadmin:webmcp-call' && typeof msg.requestId === 'string' && typeof msg.tool === 'string') {
      const descriptor = bridge.getTool(msg.tool);
      if (!descriptor || !isStrictReadOnly(descriptor)) {
        window.parent.postMessage(
          {
            type: 'svadmin:webmcp-result',
            requestId: msg.requestId,
            tool: msg.tool,
            ok: false,
            error: 'Cross-frame bridge permits strictly read-only tools.',
          },
          event.origin,
        );
        return;
      }
      const res = await bridge.callTool(msg.tool, (msg.args as Record<string, unknown>) ?? {});
      window.parent.postMessage(
        {
          type: 'svadmin:webmcp-result',
          requestId: msg.requestId,
          tool: msg.tool,
          ok: res.ok,
          data: res.data,
          error: res.error,
        },
        event.origin,
      );
    }
  };

  window.addEventListener('message', onMessage);
  return () => {
    controller.abort();
    window.removeEventListener('message', onMessage);
  };
}
```

### 宿主工作台只读代理控制器

```ts
import {
  getSvadminAgentBridge,
  isPotentiallyTrustworthyOrigin,
  type WebMcpToolDescriptor,
} from '@svadmin/core/webmcp';

export function mountHostIframeWebMcpProxy(options: {
  getIframeWindow: () => Window | null;
  expectedGuestOrigin: string;
  timeoutMs?: number;
}) {
  if (!isPotentiallyTrustworthyOrigin(options.expectedGuestOrigin)) {
    throw new Error('Expected guest origin must be a canonical HTTPS or localhost origin.');
  }
  const bridge = getSvadminAgentBridge();
  const timeoutMs = options.timeoutMs ?? 3_500;
  let proxyController: AbortController | null = null;
  let seq = 0;
  const pending = new Map<string, { tool: string; resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  const revokeAll = (reason = 'Embedded drawer closed') => {
    proxyController?.abort();
    proxyController = null;
    for (const [id, entry] of pending.entries()) {
      pending.delete(id);
      entry.reject(new Error(reason));
    }
  };

  const onMessage = (event: MessageEvent) => {
    const frameWin = options.getIframeWindow();
    if (!frameWin || event.origin !== options.expectedGuestOrigin || event.source !== frameWin) return;
    if (!event.data || typeof event.data !== 'object') return;
    const msg = event.data as Record<string, unknown>;

    if (msg.type === 'svadmin:webmcp-tools' && Array.isArray(msg.tools)) {
      proxyController?.abort();
      proxyController = new AbortController();

      for (const raw of msg.tools as WebMcpToolDescriptor[]) {
        const a = raw?.annotations;
        // Defense-in-depth host gate: never register mutating or confirmation-gated guest tools
        if (!a || a.readOnlyHint !== true || a.consequentialHint || a.destructiveHint || a.requiresConfirmation) {
          continue;
        }
        bridge.registerTool(
          {
            name: `collab_${raw.name}`,
            origin: options.expectedGuestOrigin,
            description: `[Embedded Read-Only] ${raw.description}`,
            inputSchema: raw.inputSchema,
            annotations: {
              readOnlyHint: true,
              consequentialHint: false,
              untrustedContentHint: Boolean(a.untrustedContentHint),
              destructiveHint: false,
              idempotentHint: true,
              requiresConfirmation: false,
            },
            execute: (args, { signal }) =>
              new Promise((resolve, reject) => {
                const target = options.getIframeWindow();
                if (!target) {
                  reject(new Error('Embedded frame is unavailable.'));
                  return;
                }
                const requestId = `rpc-${Date.now()}-${++seq}`;
                const timer = setTimeout(() => {
                  pending.delete(requestId);
                  reject(new Error(`Cross-frame tool '${raw.name}' timed out after ${timeoutMs}ms.`));
                }, timeoutMs);
                signal.addEventListener(
                  'abort',
                  () => {
                    clearTimeout(timer);
                    pending.delete(requestId);
                    reject(new Error(`Cross-frame tool '${raw.name}' aborted.`));
                  },
                  { once: true },
                );
                pending.set(requestId, {
                  tool: raw.name,
                  resolve: (val) => {
                    clearTimeout(timer);
                    resolve(val);
                  },
                  reject: (err) => {
                    clearTimeout(timer);
                    reject(err);
                  },
                });
                target.postMessage(
                  { type: 'svadmin:webmcp-call', requestId, tool: raw.name, args },
                  options.expectedGuestOrigin,
                );
              }),
          },
          { signal: proxyController.signal },
        );
      }
      return;
    }

    if (msg.type === 'svadmin:webmcp-result' && typeof msg.requestId === 'string') {
      const hit = pending.get(msg.requestId);
      if (!hit || hit.tool !== msg.tool) return;
      pending.delete(msg.requestId);
      if (msg.ok === true) hit.resolve(msg.data);
      else hit.reject(new Error(typeof msg.error === 'string' ? msg.error : 'Guest tool execution failed.'));
    }
  };

  window.addEventListener('message', onMessage);
  return {
    requestDiscovery() {
      options.getIframeWindow()?.postMessage(
        { type: 'svadmin:webmcp-discover', requestId: `disc-${++seq}` },
        options.expectedGuestOrigin,
      );
    },
    revokeAll,
    destroy() {
      revokeAll('Host proxy destroyed');
      window.removeEventListener('message', onMessage);
    },
  };
}
```

代理工具带上 `origin: expectedGuestOrigin` 注册后，宿主侧 Agent 即可直接通过标准 W3C 双向授权调用 `await document.modelContext.getTools({ fromOrigins: [expectedGuestOrigin] })` 发现子页面只读协同工具，并通过 `await document.modelContext.executeTool(...)` 执行调用。

## 安全与治理防线

1. **防提示词注入字段白名单（`projectSafeAgentRecord`）**：所有返回给 Agent 的记录均经过 `@svadmin/core/webmcp` 的 `projectSafeAgentRecord` 过滤，严格剔除未在 `ResourceDefinition.fields` 声明的冗余字段、原型链属性、`password` 类型字段及匹配凭据特征（`token`、`secret`、`password`、`apiKey`）的敏感键，并对超长字符串截断。
2. **协议级二次确认门禁**：所有标记 `requiresConfirmation: true`、`consequentialHint: true` 或 `destructiveHint: true` 的工具在未收到 `context.userConfirmed === true` 时统一返回 `{ ok: false, status: 'confirmation_required' }`，从协议层阻断静默越权提交。
3. **CI 控件语义门禁（`scanAgentReadiness`）**：在 `@svadmin/mcp` 的 `scanVibeGovernance` 中开启 `checkAgentSemantics: true`（或直接调用 `scanAgentReadiness`），可在 CI 阶段自动拦截缺少无障碍角色的 `<div onclick>` / `<span onclick>` 非语义点击容器。
