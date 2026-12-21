import type {
  AgentEvent,
  AgentProvider,
  ChatContext,
  ChatMessage,
  DataProvider,
  ResourceDefinition,
} from '@svadmin/core';
import { messageText } from '@svadmin/ai-elements/contracts';
import {
  createOpenAiAgentProvider,
  type OpenAiChatCompletionChunk,
} from '@svadmin/ai-elements/openai-sse';
import {
  createThoughtChainTracker,
  type ThoughtChainNode,
} from '@svadmin/ai-elements/thought-chain';
import type {
  ChatSlashCommandItem,
  ChatUsageTelemetry,
} from '@svadmin/ai-elements';
import { createInventoryChatProvider } from './inventoryAssistant';

/**
 * 全局悬浮 Copilot 推理管线：
 * 1. 基于 `createOpenAiAgentProvider` 模拟并解析真实 OpenAI `/v1/chat/completions` `text/event-stream` SSE 帧：
 *    - 第一阶段流式推送 `delta.reasoning_content` 意图路由思考与多切片 `delta.tool_calls` JSON 参数；
 *    - 执行只读 `@svadmin/mcp` 内存库工具查询并产出 `tool_result`；
 *    - 第二阶段通过 SSE 增量推送 `delta.content` 业务报告与最终 `usage` Token 遥测；
 * 2. 通过 `createThoughtChainTracker` 实时聚合各步骤耗时（`durationMs`）与输入输出载荷，驱动 `<ChatDialog>` 顶部 `<ThoughtChain>` 面板。
 */

export interface GlobalCopilotReactiveState {
  readonly thoughtNodes: readonly ThoughtChainNode[];
  readonly usageTelemetry: ChatUsageTelemetry | undefined;
}

type CopilotStateListener = (state: GlobalCopilotReactiveState) => void;

const stateListeners = new Set<CopilotStateListener>();
let currentState: GlobalCopilotReactiveState = {
  thoughtNodes: [],
  usageTelemetry: undefined,
};

function publishCopilotState(patch: Partial<GlobalCopilotReactiveState>): void {
  currentState = { ...currentState, ...patch };
  for (const listener of stateListeners) {
    listener(currentState);
  }
}

export function getGlobalCopilotState(): GlobalCopilotReactiveState {
  return currentState;
}

export function resetGlobalCopilotState(): void {
  currentState = { thoughtNodes: [], usageTelemetry: undefined };
  for (const listener of stateListeners) {
    listener(currentState);
  }
}

export function subscribeGlobalCopilotState(listener: CopilotStateListener): () => void {
  stateListeners.add(listener);
  listener(currentState);
  return () => {
    stateListeners.delete(listener);
  };
}

export const COPILOT_SLASH_COMMANDS: readonly ChatSlashCommandItem[] = [
  {
    key: 'low-stock',
    command: 'low-stock',
    label: 'Low-Stock Triage',
    description: 'Audit products below minimum stock and open purchase orders',
    template: 'Which products are below minimum stock?',
  },
  {
    key: 'summary',
    command: 'summary',
    label: 'Operations Summary',
    description: 'Snapshot inventory units, open todos, transfers, and alerts',
    template: 'Give me an inventory operations summary',
  },
  {
    key: 'reorder',
    command: 'reorder',
    label: 'Reorder Rules',
    description: 'Inspect active and pending-review reorder thresholds',
    template: 'What reorder rules are active?',
  },
  {
    key: 'transfers',
    command: 'transfers',
    label: 'Stock Transfers',
    description: 'List in-transit warehouse stock transfers',
    template: 'What stock transfers are in progress?',
  },
];

function inferOperationIntent(question: string): {
  readonly intent: string;
  readonly targetResource: string;
} {
  const q = question.toLowerCase();
  if (q.includes('low stock') || q.includes('below') || q.includes('minimum') || q.includes('低库存')) {
    return { intent: 'low_stock_audit', targetResource: 'products' };
  }
  if (q.includes('reorder')) {
    return { intent: 'reorder_rules_check', targetResource: 'reorder_rules' };
  }
  if (q.includes('transfer') || q.includes('调拨')) {
    return { intent: 'active_transfers', targetResource: 'stock_transfers' };
  }
  if (q.includes('todo') || q.includes('待办')) {
    return { intent: 'open_todos', targetResource: 'todos' };
  }
  if (q.includes('notification') || q.includes('alert') || q.includes('告警')) {
    return { intent: 'unread_alerts', targetResource: 'notifications' };
  }
  return { intent: 'operations_overview', targetResource: 'products' };
}

function encodeSseFrames(chunks: readonly OpenAiChatCompletionChunk[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const chunk of chunks) {
        const frame = `data: ${JSON.stringify(chunk)}\n\n`;
        controller.enqueue(encoder.encode(frame));
        await Promise.resolve();
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
}

function sliceTextForStreaming(text: string, chunkSize = 48): readonly string[] {
  if (text.length === 0) return [];
  const slices: string[] = [];
  for (let offset = 0; offset < text.length; offset += chunkSize) {
    slices.push(text.slice(offset, offset + chunkSize));
  }
  return slices;
}

function latestUserPrompt(messages: readonly ChatMessage[]): string {
  const latest = [...messages].reverse().find((m) => m.role === 'user');
  return latest ? messageText(latest) : '';
}

export function createGlobalCopilotAgentProvider(
  dataProvider: DataProvider,
  resourceDefinitions: ResourceDefinition[],
): AgentProvider {
  // Auto-install LiveOpenUISurfaceBridge on first Copilot initialization (lazy chunk, zero startup impact)
  void import('@svadmin/surface/svelte').then(({ installLiveOpenUISurfaceBridge }) => {
    const resourcesPolicy: Record<
      string,
      { readFields: string[]; filterFields: string[]; sortFields: string[]; maxPageSize: number }
    > = {};
    for (const res of resourceDefinitions) {
      const keys = res.fields
        .filter((f) => f.type !== 'password' && f.type !== 'otp')
        .map((f) => f.key);
      if (!keys.includes('id')) keys.unshift('id');
      resourcesPolicy[res.name] = {
        readFields: keys,
        filterFields: keys,
        sortFields: keys,
        maxPageSize: 50,
      };
    }
    installLiveOpenUISurfaceBridge({
      policy: { resources: resourcesPolicy },
      dataProvider,
    });
  });
  const mcpInventoryChat = createInventoryChatProvider(dataProvider, resourceDefinitions);
  let turnCounter = 0;

  return {
    async *chat(
      messages: ChatMessage[],
      chatOptions?: { signal?: AbortSignal; context?: ChatContext },
    ): AsyncGenerator<AgentEvent, void, unknown> {
      const turnStartedAt = Date.now();
      turnCounter += 1;
      const callId = `call_mcp_${turnCounter}`;
      const prompt = latestUserPrompt(messages);
      const { intent, targetResource } = inferOperationIntent(prompt);
      const activePathname = chatOptions?.context?.pathname ?? '/';

      const tracker = createThoughtChainTracker({
        onChange(nodes) {
          publishCopilotState({ thoughtNodes: nodes });
        },
      });
      publishCopilotState({ thoughtNodes: [], usageTelemetry: undefined });

      // 阶段 1：通过标准 OpenAI SSE 流式解码思考过程与多切片 tool_calls JSON 参数
      const serializedToolArgs = JSON.stringify({
        intent,
        resource: targetResource,
        route: activePathname,
        readOnly: true,
      });
      const argMid = Math.max(1, Math.floor(serializedToolArgs.length / 2));
      const planningChunks: readonly OpenAiChatCompletionChunk[] = [
        {
          id: `chatcmpl-plan-${turnCounter}`,
          model: 'gpt-4.1-mini-sse',
          choices: [
            {
              index: 0,
              delta: {
                role: 'assistant',
                reasoning_content: `Analyzing operator prompt ("${intent}") on route ${activePathname}; `,
              },
            },
          ],
        },
        {
          id: `chatcmpl-plan-${turnCounter}`,
          model: 'gpt-4.1-mini-sse',
          choices: [
            {
              index: 0,
              delta: {
                reasoning_content: `dispatching read-only MCP query against "${targetResource}".`,
              },
            },
          ],
        },
        {
          id: `chatcmpl-plan-${turnCounter}`,
          model: 'gpt-4.1-mini-sse',
          choices: [
            {
              index: 0,
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    id: callId,
                    type: 'function',
                    function: {
                      name: 'mcp_inventory_query',
                      arguments: serializedToolArgs.slice(0, argMid),
                    },
                  },
                ],
              },
            },
          ],
        },
        {
          id: `chatcmpl-plan-${turnCounter}`,
          model: 'gpt-4.1-mini-sse',
          choices: [
            {
              index: 0,
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    function: {
                      arguments: serializedToolArgs.slice(argMid),
                    },
                  },
                ],
              },
              finish_reason: 'tool_calls',
            },
          ],
        },
      ];

      const planningProvider = createOpenAiAgentProvider({
        model: 'gpt-4.1-mini-sse',
        openStream: () => encodeSseFrames(planningChunks),
      });

      for await (const event of planningProvider.chat(messages, chatOptions)) {
        if (chatOptions?.signal?.aborted) return;
        if (event.type === 'done') break;
        tracker.observeAgentEvent(event);
        yield event;
      }

      if (chatOptions?.signal?.aborted) return;

      // 阶段 2：执行真实的只读 MCP 内存库查询并上报 tool_result
      const rawInventoryReply = await mcpInventoryChat.sendMessage(messages, {
        ...(chatOptions?.signal !== undefined ? { signal: chatOptions.signal } : {}),
        ...(chatOptions?.context !== undefined ? { context: chatOptions.context } : {}),
      });
      let groundedMarkdown = '';
      if (typeof rawInventoryReply === 'string') {
        groundedMarkdown = rawInventoryReply;
      } else if (Array.isArray(rawInventoryReply)) {
        groundedMarkdown = rawInventoryReply
          .map((p) => (p.type === 'text' ? p.text : ''))
          .join('\n');
      } else if (Symbol.asyncIterator in rawInventoryReply) {
        const buf: string[] = [];
        for await (const item of rawInventoryReply) {
          buf.push(typeof item === 'string' ? item : item.type === 'text' ? item.text : '');
        }
        groundedMarkdown = buf.join('');
      }

      const lineCount = groundedMarkdown.split('\n').filter((line) => line.trim().length > 0).length;
      const toolResultEvent: AgentEvent = {
        type: 'tool_result',
        tool: 'mcp_inventory_query',
        callId,
        result: {
          success: true,
          data: {
            intent,
            resource: targetResource,
            matchedSummaryLines: lineCount,
            dataSource: 'in-memory://inventory-demo',
          },
        },
      };
      tracker.observeAgentEvent(toolResultEvent);
      yield toolResultEvent;

      if (chatOptions?.signal?.aborted) return;

      // 阶段 3：通过 OpenAI SSE 增量流式推送最终业务 Markdown 回答与 Token 遥测
      const synthStepKey = `synthesize-${turnCounter}`;
      tracker.startStep(synthStepKey, 'Synthesize Operations Brief', {
        description: `Streaming ${groundedMarkdown.length} chars via OpenAI SSE`,
      });

      const promptTokens = Math.max(24, Math.ceil(prompt.length / 3) + 42);
      const completionTokens = Math.max(32, Math.ceil(groundedMarkdown.length / 4));
      const totalTokens = promptTokens + completionTokens;
      const contentSlices = sliceTextForStreaming(groundedMarkdown, 56);

      const synthesisChunks: OpenAiChatCompletionChunk[] = contentSlices.map((slice, idx) => ({
        id: `chatcmpl-ans-${turnCounter}`,
        model: 'gpt-4.1-mini-sse',
        choices: [
          {
            index: 0,
            delta: { content: slice },
            ...(idx === contentSlices.length - 1 ? { finish_reason: 'stop' } : {}),
          },
        ],
      }));
      synthesisChunks.push({
        id: `chatcmpl-ans-${turnCounter}`,
        model: 'gpt-4.1-mini-sse',
        choices: [],
        usage: {
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          total_tokens: totalTokens,
        },
      });

      let measuredTtftMs = 4;
      const synthesisProvider = createOpenAiAgentProvider({
        model: 'gpt-4.1-mini-sse',
        openStream: () => encodeSseFrames(synthesisChunks),
        onUsage(telemetry) {
          const totalElapsed = Math.max(1, Date.now() - turnStartedAt);
          measuredTtftMs = Math.max(1, Math.min(totalElapsed, telemetry.ttftMs ?? 4));
          publishCopilotState({
            usageTelemetry: {
              model: telemetry.model ?? 'gpt-4.1-mini-sse',
              promptTokens: telemetry.promptTokens ?? promptTokens,
              completionTokens: telemetry.completionTokens ?? completionTokens,
              totalTokens: telemetry.totalTokens ?? totalTokens,
              ttftMs: measuredTtftMs,
              totalMs: totalElapsed,
            },
          });
        },
      });

      for await (const event of synthesisProvider.chat(messages, chatOptions)) {
        if (chatOptions?.signal?.aborted) return;
        if (event.type === 'done') break;
        yield event;
      }

      tracker.finishStep(synthStepKey, {
        output: {
          model: 'gpt-4.1-mini-sse',
          totalTokens,
          ttftMs: measuredTtftMs,
        },
      });
      tracker.observeAgentEvent({ type: 'done' });
      yield { type: 'done' };
    },
  };
}
