---
title: AI 界面组件
description: 基于 ChatProvider 的对话、建议、命令和洞察组件
---

`@svadmin/ai-elements` 提供 `ChatDialog`、`SmartSuggest`、`AICommandBar`、`CopilotPanel`、
`InsightCard` 和 `VoiceInput`。它们共享 Core 的
`ChatProvider`，但不会替代权限、数据域和审计边界。

## 安装

```bash
bun add @svadmin/ai-elements @svadmin/core typebox @tanstack/svelte-query svelte
```

## 配置 ChatProvider

将 `ChatProvider` 传给所属的 `AdminApp`，不要依赖模块级全局 setter：

```svelte
<script lang="ts">
import { AdminApp } from '@svadmin/ui';
import { ChatDialog } from '@svadmin/ai-elements';

const chatProvider = {
  async *sendMessage(messages, options) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
      signal: options?.signal,
    });
    if (!response.ok) throw new Error(`Chat request failed: ${response.status}`);
    if (!response.body) return;

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        if (text) yield text;
      }
      const tail = decoder.decode();
      if (tail) yield tail;
    } finally {
      reader.releaseLock();
    }
  },
};
</script>

<AdminApp {dataProvider} {resources} {chatProvider}>
  {#snippet aiAssistant({ docked, scope, ownerScope })}
    <ChatDialog
      {docked}
      {scope}
      {ownerScope}
      persistKey={`user:${currentUser.id}:assistant`}
    />
  {/snippet}
</AdminApp>
```

`ChatDialog` 默认只在内存中保存历史。传入非空 `persistKey` 才会启用
`localStorage`；键中必须包含稳定且非敏感的用户标识，防止共用浏览器的账号互相恢复历史。
宿主需要服务端历史时，应使用 `onPersist` 和 `onRestore`。恢复失败后，当前历史作用域
会停止后续写入，避免空回退覆盖远端历史；宿主可通过 `onPersistenceError` 报告错误或
提示用户。

组件样式请在应用入口引入：

```css
@import '@svadmin/ai-elements/tailwind.css';
```

Vite SSR 应将这个包使用的 Svelte 和 ESM 依赖边界加入 `ssr.noExternal`：

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  ssr: {
    noExternal: [
      '@tanstack/svelte-query',
      '@xyflow/svelte',
      '@xyflow/system',
      'katex',
      'streamdown-svelte',
    ],
  },
});
```

## 组件

- 核心消息：`Conversation`、`Message`、`Response`、`PromptInput`、`PromptSlotBar`、`Reasoning`、`Tool`、`Sources`、`InlineCitation`。
- 无头状态与闭环原语：`createChatSession`、`createDraftBackedConversationStorage`、`createGenerativeAdminLoop`（以及零 Svelte 子路径 `@svadmin/ai-elements/contracts` 中的 `createIncrementalMarkdownProcessor`、`deriveResourcePromptSlots`、`compilePromptFromSlots`）。
- 对话与工作流：`ChainOfThought`、`Checkpoint`、`Confirmation`、`Plan`、`Question`、`Queue`、`Shimmer`、`Suggestion`、`Task`。
- 上下文与生成结果：`Attachments`、`ModelSelector`、`Context`、`Artifact`、`Image`、`OpenIn`、`WebPreview`。
- 开发者输出：`Agent`、`CodeBlock`、`Commit`、`EnvironmentVariables`、`FileTree`、`JSXPreview`、`PackageInfo`、`Sandbox`、`SchemaDisplay`、`Snippet`、`StackTrace`、`Terminal`、`TestResults`。
- 语音：`AudioPlayer`、`MicSelector`、`Persona`、`SpeechInput`、`Transcription`、`VoiceSelector`。
- 工作流画布：`Canvas`、`Connection`、`Controls`、`Edge`、`Node`、`Panel`、`Toolbar`。
- 工具扩展：`CopyButton`、`Loader`、`ContextIcon`、`TokensWithCost`、`ToolStatusBadge`、`PromptInputSpeechButton`。
- `ChatDialog`：浮动对话窗口，支持流式 Markdown、上下文和动作。
- `SmartSuggest`：在字段内提供低打扰建议。
- `AICommandBar`：为命令面板增加自然语言查询。
- `CopilotPanel`：当前页面的上下文助手。
- `InsightCard`：把有边界的数据摘要为可读洞察。
- `VoiceInput`：通过浏览器语音识别输入文本。

消息内容使用可扩展的 `parts` 模型，支持文本、reasoning、工具调用、来源、附件和审批等结构化内容。

生成式组件必须通过 TypeBox schema 注册。模型提供的 props 会先经过运行时解码。
根对象 schema 默认采用严格模式，即使没有重复设置 `additionalProperties: false`，
未声明字段也会被拒绝：

```svelte
<script lang="ts">
  import { Type } from 'typebox';
  import { ChatDialog, defineGeneratedComponent } from '@svadmin/ai-elements';
  import InventorySummary from './InventorySummary.svelte';

  const componentRegistry = {
    InventorySummary: defineGeneratedComponent({
      component: InventorySummary,
      schema: Type.Object({
        warehouse: Type.String(),
        count: Type.Integer({ minimum: 0 }),
      }),
    }),
  };
</script>

<ChatDialog {componentRegistry} />
```

## AI 工作区参考边界

external AI workspace patterns 值得参考的是 AI 对话产品模型：欢迎态和建议、会话列表、
`Sender` 输入、消息流式输出、推理过程、工具调用、任务进度和命令行入口。
SVAdmin 已将这些能力映射到 Svelte 原生组件：

| external AI workspace patterns 交互模型 | SVAdmin 实现 | 当前状态 |
| --- | --- | --- |
| Welcome / Suggestion | `ConversationEmptyState`、`Suggestion`、`SmartSuggest` | `stable` |
| Conversation / Message / Bubble | `Conversation`、`Message`、`Response` | `stable` |
| Sender | `PromptInput` 复合组件 | `stable` |
| Streaming / Stop / Retry | `ChatProvider`、`ChatDialog` | `stable` |
| Thought / Tool | `Reasoning`、`ChainOfThought`、`Tool`、`AgentProvider` | `stable` |
| Confirmation | `Confirmation`、`needsApproval`、`executeAdminTool` | `stable` |
| Task / Plan / Queue | `Task`、`Plan`、`Queue`、`Checkpoint` | `experimental` |
| 命令行工具 | `AICommandBar` | `stable` |

这里的“参考”是交互与产品模型，不是引入 React 或复制 external AI workspace patterns 的
API。企业级边界必须保持：当前租户/资源/权限上下文、服务端二次授权、
敏感数据脱敏、写操作确认、审计记录和会话隔离。模型输出不能直接成为
可信 mutation。

`AI_WORKSPACE_CAPABILITIES` 是可测试的机器契约；只有 `stable` 能力属于
当前企业级 AI 工作台核心闭环，`experimental` 能力不得对外宣称为稳定交付。

Agent 工具使用同一套 TypeBox 边界。必须通过 `executeAdminTool` 执行来自模型的参数，
确保工具实现接收到的是已经过 `Value.Decode` 校验和转换的数据：

```ts
import { Type } from 'typebox';
import { defineAdminTool, executeAdminTool } from '@svadmin/core';

const searchInventory = defineAdminTool({
  name: 'searchInventory',
  description: '按仓库查询库存',
  parameters: Type.Object({
    warehouse: Type.String(),
    limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  }),
  readOnly: true,
  execute: async ({ warehouse, limit }) => inventory.search({ warehouse, limit }),
});

await executeAdminTool(searchInventory, modelArguments);
```

导出的 `AI_ELEMENT_PARITY` 清单会分别记录固定上游提交的包导出面、行为验证和
视觉验证状态。导出名称为 exact 并不自动代表交互或像素级 1:1。`JSXPreview`
使用受限且经过 TypeBox 校验的解析器；`Tool.getStatusBadge` 返回供 Svelte 渲染的
状态元数据，而不是 React 元素。这两项均标记为有意的行为差异。

## 增量流式 Markdown 与货币金额防护

`<Response>` 内置 `createIncrementalMarkdownProcessor` 预处理管线，在不降低 HTML 转义安全边界（`skipHtml={true}`）的前提下解决长篇流式输出重绘抖动与金额误触发公式的问题：

- **按标题增量分段缓存（`incremental={true}`）**：以代码块之外的 `#`~`###` 标题为边界切分已冻结前置章节（`frozenSections`）与末尾活跃段落（`activeTail`），流式增长期间仅对末尾活跃段落重做转换。
- **未闭合语法即时补全（`completeIncompleteSyntax`）**：`streaming={true}` 期间自动闭合尚未输出完毕的围栏代码块、行内反引号、`**` 粗体、`~~` 删除线、`[文本](链接` 以及 GFM 表格首行分隔线（`| --- | --- |`），避免流式表格在表头刚到达时退化为纯文本闪烁。
- **货币字面量公式误判防护（`protectCurrencyMath={true}`）**：自动转义正文中的美元金额（如 `$19.99 to $49.99`、`$1,200`、`$50k`），防止同一段落内多个单 `$` 误触发 LaTeX 数学模式，同时完整保留 `$$...$$` 块级公式与 `$x + 1$` 行内公式。

```svelte
<script lang="ts">
  import { Response } from '@svadmin/ai-elements';

  let partialMarkdown = $state('## 季度履约诊断\n客单价区间从 $19.99 提升至 $49.99。\n\n| 仓库 | 库存 |\n| 华东仓 | 120');
</script>

<Response
  text={partialMarkdown}
  streaming={true}
  incremental={true}
  protectCurrencyMath={true}
/>
```

在纯 TypeScript 服务、Web Worker 或测试中，也可直接从零 Svelte 子路径 `@svadmin/ai-elements/contracts` 按需导入底层函数：

```ts
import {
  completeIncompleteStreamingMarkdown,
  createIncrementalMarkdownProcessor,
  protectCurrencyDollarAmounts,
  splitIncrementalMarkdownSections,
} from '@svadmin/ai-elements/contracts';

const processor = createIncrementalMarkdownProcessor(128);
const safeChunk = processor.process(rawChunk, {
  streaming: true,
  incremental: true,
  protectCurrencyMath: true,
});
```

## 结构化提示词词槽（`PromptSlotBar`）

在中后台运营场景中，纯自由文本提问容易导致模型拼错资源标识符或状态枚举键。`deriveResourcePromptSlots` 可直接从宿主的 `ResourceDefinition[]` 自动派生**意图（`intent`）**、**目标资源（`resource`）**、最多 2 个**状态/枚举字段（`field:<key>`）**与 1 个**搜索/数值阈值字段（`query:<key>`）**，交由 `<PromptSlotBar>` 渲染为行内紧凑词槽条，并通过 `compilePromptFromSlots` 编译为无歧义的结构化指令前缀：

```svelte
<script lang="ts">
  import {
    PromptSlotBar,
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '@svadmin/ai-elements';
  import type { ResourceDefinition } from '@svadmin/core';

  let { resources }: { resources: readonly ResourceDefinition[] } = $props();

  const slotPack = $derived(deriveResourcePromptSlots(resources, 'sales_orders'));
  let slotValues = $derived<PromptSlotValues>({ ...slotPack.initialValues });
  let freeText = $state('');

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const compiled = compilePromptFromSlots(slotPack.slots, slotValues, freeText);
    // 示例输出:
    // [Intent: Filter & Diagnose (filter)] [Resource: Sales Orders (sales_orders)] [Status: Pending (pending)]
    // 排查超时未出库订单
    sendToAssistant(compiled.prompt, compiled.activeSlots);
  }
</script>

<form onsubmit={handleSubmit}>
  <PromptSlotBar slots={slotPack.slots} bind:values={slotValues} />
  <input
    type="text"
    bind:value={freeText}
    placeholder="补充排查说明（可选）…"
  />
  <button type="submit">发送指令</button>
</form>
```

`<CopilotPanel>` 已默认集成该能力（`enablePromptSlots={true}`），会根据当前路由所在的 `currentResource` 自动切换词槽选项。

## 无头多会话状态机（`createChatSession`）

`createChatSession` 提供面向 Svelte 5 Runes 的无头多会话与流式状态机，定位与数据查询侧的 [`useRequest`](/zh-cn/hooks/data/) 对齐，统一收口会话列表、流式取消/重试、受认证身份隔离的 IndexedDB 持久化与写操作挂起审批队列：

- **多会话生命周期**：响应式暴露 `conversations`、`activeConversationId`、`messages`、`status`（`'idle' | 'streaming' | 'awaiting_approval' | 'error'`），支持 `createConversation`、`switchConversation`、`renameConversation`、`deleteConversation` 及首条提问自动摘要标题。
- **纪元隔离与断线重试**：每次 `send()` 或切换会话都会自动递增请求纪元并触发旧 `AbortController.abort()`；瞬态网络中断时按 `maxStreamRetries`（默认 `1`）与 `retryBaseDelayMs`（默认 `120ms`）自动指数退避重连，亦可通过 `retryLast()` 手动重发。
- **受控 IndexedDB 会话存储**：通过 `createDraftBackedConversationStorage(draftStore, identity)` 直接桥接 [`@svadmin/core/browser-storage`](/zh-cn/guides/browser-storage/) 的 `ScopedDraftStore`，实现按租户与用户会话隔离的本地历史恢复。

```ts
import {
  createChatSession,
  createDraftBackedConversationStorage,
} from '@svadmin/ai-elements';
import { createScopedDraftStore, defineDraftContract } from '@svadmin/core/browser-storage';
import { Type } from 'typebox';

const chatDraftContract = defineDraftContract({
  id: 'copilot-threads',
  version: 1,
  ttlMs: 7 * 24 * 60 * 60 * 1000,
  schema: Type.Object({
    threads: Type.Array(Type.Any()),
  }),
});

const draftStore = createScopedDraftStore({ contract: chatDraftContract });

const session = createChatSession({
  provider: () => chatProvider,
  context: () => ({ currentResource: 'products', currentView: 'list' }),
  storage: createDraftBackedConversationStorage(draftStore, () => ({
    userId: currentUser.id,
    tenantId: currentUser.tenantId,
    scopeKey: 'admin-copilot',
  })),
  maxStreamRetries: 2,
});

await session.hydrate();
await session.send('汇总当前低库存 SKU');
```

## 生成式管理后台双向闭环（`createGenerativeAdminLoop`）

当 AI 助手或[响应式 Surface 画布](/zh-cn/guides/reactive-surface/)发起受控写操作（`create` / `update` / `delete`）时，`createGenerativeAdminLoop` 将权限预检、人工确认门禁、结构化审计日志与宿主数据视图缓存自动刷新串联为单一闭环：

1. **资源白名单与权限预检**：仅放行 `allowedResources` 内的资源，并在调用 `DataProvider` 前执行 `AccessControlProvider.can` 校验。
2. **强制人工确认门禁**：通过 `confirmMutation` 拦截写操作（其中 `delete` 永远强制要求人工确认，未配置回调时一律拒绝静默执行）。
3. **跨栈缓存自动失效与实时刷新**：写操作执行成功并写入 `AuditLogProvider` 后，自动调用 `@svadmin/core/request-cache` 的 `invalidateRequestCache` 失效并后台静默重查匹配的 `useRequest` SWR 缓存，同时按 `[resource]` 与 `['svadmin', resource]` 失效传入的 TanStack `queryClient`，最后触发 `onResourceRefreshed` 回调（例如联动刷新当前页面的 `SurfaceRenderer.refresh()`），让宿主已打开的 `<AutoTable>`、详情页与监控画布即时同步最新数据。

```svelte
<script lang="ts">
  import {
    CopilotPanel,
    createChatSession,
    createGenerativeAdminLoop,
  } from '@svadmin/ai-elements';
  import { useQueryClient } from '@tanstack/svelte-query';

  const queryClient = useQueryClient();

  const chatSession = createChatSession({
    provider: chatProvider,
  });

  const adminLoop = createGenerativeAdminLoop({
    dataProvider,
    allowedResources: ['products', 'sales_orders'],
    accessControlProvider,
    auditLogProvider,
    queryClient,
    // 将写操作挂起至 chatSession.pendingApprovals，由 CopilotPanel 顶部确认卡片交由管理员审批
    confirmMutation: ({ operation, origin }) =>
      chatSession.requestApproval({ operation, origin }),
    onResourceRefreshed({ resource, kind, invalidatedCacheKeys }) {
      console.info(`[LiveLoop] ${kind} ${resource} 已刷新缓存:`, invalidatedCacheKeys);
      surfaceRenderer?.refresh();
    },
  });

  async function proposeRestock(productId: string, nextStock: number): Promise<void> {
    const outcome = await adminLoop.execute(
      {
        kind: 'update',
        resource: 'products',
        id: productId,
        variables: { stock: nextStock },
      },
      {
        threadId: chatSession.activeConversationId,
        userId: currentUser.id,
        tenantId: currentUser.tenantId,
      },
    );
    chatSession.recordActionOutcome(outcome, `补货更新 #${productId}`);
  }
</script>

<CopilotPanel
  open={true}
  pendingApprovals={chatSession.pendingApprovals}
  onResolveApproval={(id, approved) => chatSession.resolveApproval(id, approved)}
/>
```

## 可信 AI 契约

1. 发送给模型的上下文必须受当前租户、资源和权限约束。
2. 只读建议与会修改数据的动作必须有明确差异。
3. 破坏性、计费、权限和批量动作必须由用户确认，不能由生成文本自动执行。
4. 失败要说明影响范围和恢复方式；成功遵循一个事件一个主反馈面的规则。
5. AI 输出不能绕过服务端授权、审计日志或数据脱敏。

界面生成和验收规则见[设计原则](/zh-cn/guides/design-principles/)与
[界面生成规范](/zh-cn/guides/interface-generation/)。

## ChatDialog 多会话线程、内联画布与多步任务编排器

`<ChatDialog>` 支持直接传入 `session`（`createChatSession`）启用多会话线程切换栏，传入 `promptSlots` 在输入框上方挂载结构化词槽条，并通过 `surfaceCanvas` 代码片段在助手回复气泡内渐进式实时渲染 ```` ```surface-dsl ```` 画布。

针对长耗时多步任务，`createAgentTaskOrchestrator`（已在 `AI_WORKSPACE_CAPABILITIES` 中将 `task-progress` 晋升为 `'stable'`）将 AG-UI 的 `STEP_STARTED`、`STEP_FINISHED`、`STATE_SNAPSHOT`、`STATE_DELTA` 事件与计划确认门禁、单步重试及一键 `Checkpoint` 检查点回滚（同时恢复消息历史与业务状态快照）打通：

```ts
import { createAgentTaskOrchestrator } from '@svadmin/ai-elements';

const orchestrator = createAgentTaskOrchestrator({
  initialPlan: {
    title: '租户数据结构升级',
    requireApproval: true,
    steps: [{ id: 's1', title: '校验变更差异' }, { id: 's2', title: '执行迁移' }],
  },
  getMessages: () => session.messages,
});
orchestrator.approvePlan();
const cp = orchestrator.createCheckpoint('迁移前基线', 's1');
// 随时一键回滚会话消息与业务状态快照：
orchestrator.restoreCheckpoint(cp.id);
```

## 富交互指令输入（`/` 斜杠指令、`@` 业务实体引用、粘贴/拖拽附件）与审批前改参（Edit-before-Approve）

`<ChatDialog>` 输入区原生支持 `/` 斜杠指令菜单（`slashCommands`）、`@` 实时业务实体检索菜单（`mentionItems` / 异步 `onSearchMentions`）、剪贴板截图粘贴与本地文件拖拽上传，并在工具审批卡片（`<ChatActionApprovalCard>`）中提供**审批前内联修改参数（Edit-before-Approve HITL）**及底部实时 Token / 首字延迟遥测条（`usageTelemetry`）：

```svelte
<script lang="ts">
  import { ChatDialog, type ChatSlashCommandItem, type ChatMentionEntityItem } from '@svadmin/ai-elements';

  const slashCommands: ChatSlashCommandItem[] = [
    { id: 'audit', command: 'audit', label: '合规库存巡检', template: '/audit 排查库存异常 SKU ' },
  ];
  const mentionItems: ChatMentionEntityItem[] = [
    { id: 'SKU-101', label: '华东核心仓 #101', resource: 'warehouses' },
  ];
</script>

<ChatDialog
  {slashCommands}
  {mentionItems}
  allowEditableApproval={true}
  usageTelemetry={{ promptTokens: 420, completionTokens: 185, ttftMs: 210, model: 'enterprise-v4' }}
  onApproveAction={(toolCallId, approved, editedArgs) => {
    // 管理员可在点击批准前直接微调模型生成的写操作参数
    console.info('审批结果:', toolCallId, approved, editedArgs);
  }}
/>
```

## OpenAI 兼容 SSE 流式适配器与 `<ThoughtChain>` 多步执行时间线

通过 `createOpenAiAgentProvider`（或独立子路径 `@svadmin/ai-elements/openai-sse` 中的 `parseOpenAiSseStream`、`openAiChunksToAgentEvents`），可直接对接标准 `/v1/chat/completions` 及企业私有推理网关的 `text/event-stream` 流：原生支持 `delta.content`、`delta.reasoning_content`、多并发 `delta.tool_calls` 分片 JSON 重组、首字延迟（TTFT）/Token `usage` 统计以及 `429 / 502 / 503 / 504` 首字节前指数退避重试。

配合 `createThoughtChainTracker`（`@svadmin/ai-elements/thought-chain`）与 `<ThoughtChain>` 组件（或 `<ChatDialog thoughtChainItems>`），可将 AG-UI 的 `STEP_STARTED` / `STEP_FINISHED` 与工具调用/思考事件统一渲染为带毫秒级耗时与可折叠载荷检视的步骤链：

```svelte
<script lang="ts">
  import {
    ThoughtChain,
    createOpenAiAgentProvider,
    createThoughtChainTracker,
  } from '@svadmin/ai-elements';

  const tracker = createThoughtChainTracker();
  const provider = createOpenAiAgentProvider({
    endpoint: '/api/llm/v1/chat/completions',
    model: 'reasoning-pro',
    maxRetries: 2,
    onUsage: (telemetry) => console.info('SSE usage:', telemetry),
  });

  async function runAudit(): Promise<void> {
    for await (const ev of provider.chat([
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: '巡检高价值结算分片' }] },
    ])) {
      tracker.observeAgentEvent(ev);
    }
  }
</script>

<ThoughtChain items={tracker.getNodes()} title="智能体执行轨迹" locale="zh" />
```

---

## 企业级 AI 治理、RAG、遥测与多智能体交接卡片

`@svadmin/ai-elements` 内全部 `480/480` 个 `.svelte` 组件均已实现零 `<style>` 纯 Tailwind CSS v4 闭环（通过 `@svadmin/ai-elements/tailwind.css` 引入）。可在 `CopilotPanel`、`ChatDialog` 或独立审计工作台中直接组合以下企业级卡片：

| 卡片组件 | 适用场景与核心能力 |
| --- | --- |
| `ToolCallCard` / `ThoughtToolResultCard` | 单次工具调用生命周期、入参/返回值折叠检视、耗时徽章与重试回调 |
| `ToolApprovalBatchCard` | 多工具批量人机协同（HITL）审批门禁，支持 `low \| medium \| high` 风险分级、一键“仅选安全项”、审计备注及批量放行/拒绝 |
| `ExecutionPlanCard` / `SubagentTaskCard` | 多步执行计划进度跟踪与并行子智能体（Subagent）任务状态监控 |
| `AgentHandoffCard` | A2A / MCP Sampling / Swarm 跨智能体委派与上下文移交卡片，展示 Token 压缩率、敏感密钥脱敏计数、跳点过滤与人工放行/拦截 |
| `KnowledgeIngestionCard` / `RetrievalProvenanceCard` | RAG 文档 OCR/AST 解析、切片去重、向量化入库流水线监控（单文档重试/全量重建索引）与检索溯源卡片 |
| `CitationVerificationCard` | 声明级事实核查与幻觉审计卡片（`supported \| partial \| contradicted \| unverified`），提供接地得分与原文摘录对比抽屉 |
| `StructuredOutputValidatorCard` | 受限解码与 TypeBox / JSON Schema / OpenUI AST 结构化输出校验器，支持字段路径级错误定位与 `onAutoRepair` |
| `BrowserComputerUseCard` | 浏览器/GUI 智能体（`playwright-cdp \| cloud-browser \| desktop-vm \| webmcp-dom`）操作轨迹检视器，支持登录/验证码阻塞时操作员一键接管（`onTakeOver`）与恢复 |
| `AgentSandboxExecutionCard` | 隔离沙箱命令/代码执行终端、退出码、资源配额与产物检视卡片 |
| `ModelRoutingCard` / `ModelComparisonCard` | 多模型路由与熔断降级检视器（时延优先/成本优先/金丝雀对冲）及多模型输出并排评测卡片 |
| `ContextBudgetBar` / `ContextCacheMetricsCard` | 上下文窗口预算条与 Prompt 前缀/KV 缓存命中率、节省金额（USD）及首字时延（TTFT）收益卡片 |
| `VoiceSessionTelemetryCard` | WebRTC / WebSocket-PCM / SIP 全双工实时语音会话遥测卡片（RTT、抖动、丢包率、VAD 打断计数与静音/挂断控制） |
| `McpServerStatusCard` / `GuardrailPolicyCard` | MCP 服务端连接健康度/工具清单卡片与输入输出安全护栏策略判定卡片 |
| `MemoryContextCard` / `PromptVariableFormCard` | 作用域长期记忆检视器与强类型 `{{variable}}` 提示词模板参数运行卡片 |
