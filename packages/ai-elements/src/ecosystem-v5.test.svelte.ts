import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import {
  ChatDialog,
  ThoughtChain,
  createOpenAiAgentProvider,
  createThoughtChainTracker,
  parseOpenAiSseStream,
  type ChatUsageTelemetry,
} from './index.js';
import { resetChatProvider, setAgentProvider } from '@svadmin/core';

function createSseResponse(lines: readonly string[], status = 200): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(line));
      }
      controller.close();
    },
  });
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('Ecosystem V5 — @svadmin/ai-elements OpenAI SSE Adapter & ThoughtChain Timeline', () => {
  it('parses chunked OpenAI SSE frames with reasoning_content, fragmented tool_calls JSON, usage telemetry, and 503 retry', async () => {
    const sseChunks = [
      'data: {"id":"cmpl-1","model":"deepseek-r1","choices":[{"index":0,"delta":{"reasoning_content":"Checking APAC "}}]}\n\n',
      'data: {"id":"cmpl-1","model":"deepseek-r1","choices":[{"index":0,"delta":{"reasoning_content":"ledger..."}}]}\n\n',
      'data: {"id":"cmpl-1","model":"deepseek-r1","choices":[{"index":0,"delta":{"tool_calls":[{"index":0,"id":"call_9","type":"function","function":{"name":"queryLedger","arguments":"{\\"region\\":\\""}}]}}]}\n\n',
      'data: {"id":"cmpl-1","model":"deepseek-r1","choices":[{"index":0,"delta":{"tool_calls":[{"index":0,"function":{"arguments":"APAC\\",\\"limit\\":20}"}}]},"finish_reason":"tool_calls"}]}\n\n',
      'data: {"id":"cmpl-1","model":"deepseek-r1","choices":[{"index":0,"delta":{"content":"Found **20** matching entries."},"finish_reason":"stop"}],"usage":{"prompt_tokens":140,"completion_tokens":52,"total_tokens":192}}\n\n',
      'data: [DONE]\n\n',
    ];

    const rawResp = createSseResponse(sseChunks);
    const parsedFrames = [];
    if (rawResp.body) {
      for await (const frame of parseOpenAiSseStream(rawResp.body)) {
        parsedFrames.push(frame);
      }
    }
    expect(parsedFrames.length).toBe(5);

    let fetchCalls = 0;
    const telemetryRecords: ChatUsageTelemetry[] = [];
    const provider = createOpenAiAgentProvider({
      endpoint: '/v1/chat/completions',
      model: 'deepseek-r1',
      maxRetries: 2,
      initialRetryDelayMs: 5,
      onUsage: (snap) => telemetryRecords.push(snap),
      fetchImpl: async () => {
        fetchCalls += 1;
        if (fetchCalls === 1) {
          return new Response('Service Unavailable', { status: 503 });
        }
        return createSseResponse(sseChunks);
      },
    });

    const events = [];
    for await (const ev of provider.chat([
      { id: 'm1', role: 'user', createdAt: 1, parts: [{ type: 'text', text: 'Audit APAC ledger' }] },
    ])) {
      events.push(ev);
    }

    expect(fetchCalls).toBe(2);
    const reasoningText = events
      .filter((e) => e.type === 'reasoning')
      .map((e) => e.content)
      .join('');
    expect(reasoningText).toBe('Checking APAC ledger...');

    const toolCall = events.find((e) => e.type === 'tool_call');
    expect(toolCall).toEqual({
      type: 'tool_call',
      callId: 'call_9',
      tool: 'queryLedger',
      args: { region: 'APAC', limit: 20 },
    });

    const answerText = events
      .filter((e) => e.type === 'text')
      .map((e) => e.content)
      .join('');
    expect(answerText).toBe('Found **20** matching entries.');
    expect(events.at(-1)?.type).toBe('done');
    expect(telemetryRecords.length).toBe(1);
    expect(telemetryRecords[0]?.promptTokens).toBe(140);
    expect(telemetryRecords[0]?.completionTokens).toBe(52);
    expect(telemetryRecords[0]?.totalTokens).toBe(192);
  });

  it('aggregates AgentEvent & AG-UI step streams via createThoughtChainTracker and renders collapsible ThoughtChain in ChatDialog', async () => {
    let clock = 1000;
    const tracker = createThoughtChainTracker({ now: () => clock });
    const agObserver = tracker.asAgUiObserver();

    agObserver.onStepStarted?.({ stepName: 'Policy Slice', stepId: 'step-policy' });
    clock = 1140;
    agObserver.onStepFinished?.({ stepName: 'Policy Slice', stepId: 'step-policy' });

    tracker.observeAgentEvent({ type: 'reasoning', content: 'Analyzing multi-tenant filters. ' });
    clock = 1260;
    tracker.observeAgentEvent({
      type: 'tool_call',
      callId: 'tc-1',
      tool: 'fetchOrders',
      args: { status: 'pending' },
    });
    clock = 1480;
    tracker.observeAgentEvent({
      type: 'tool_result',
      callId: 'tc-1',
      tool: 'fetchOrders',
      result: { success: true, data: { count: 12 } },
    });
    tracker.observeAgentEvent({ type: 'done' });

    const nodes = tracker.getNodes();
    expect(nodes.length).toBe(3);
    expect(nodes[0]).toMatchObject({
      key: 'step-policy',
      title: 'Policy Slice',
      status: 'success',
      durationMs: 140,
    });
    expect(nodes[1]).toMatchObject({
      title: 'Reasoning & Planning',
      status: 'success',
      durationMs: 120,
    });
    expect(nodes[2]).toMatchObject({
      key: 'tc-1',
      title: 'Tool · fetchOrders',
      status: 'success',
      durationMs: 220,
    });

    const standalone = render(ThoughtChain, {
      props: {
        items: nodes,
        defaultExpandedKeys: ['tc-1'],
        locale: 'en',
      },
    });
    expect(standalone.getByTestId('thought-chain')).toBeTruthy();
    expect(standalone.container.textContent).toContain('fetchOrders');
    expect(standalone.container.textContent).toContain('220 ms');
    expect(standalone.container.textContent).toContain('"count": 12');

    const toggleBtn = standalone.container.querySelector<HTMLButtonElement>('[data-thought-toggle="tc-1"]');
    expect(toggleBtn).not.toBeNull();
    if (toggleBtn) await fireEvent.click(toggleBtn);
    standalone.unmount();

    setAgentProvider({
      async *chat() {
        yield { type: 'done' };
      },
    });
    try {
      render(ChatDialog, {
        props: {
          defaultOpen: true,
          thoughtChainItems: nodes,
        },
      });
      const chainInDialog = await screen.findByTestId('thought-chain');
      expect(chainInDialog.textContent).toContain('Policy Slice');
      expect(chainInDialog.textContent).toContain('Tool · fetchOrders');
    } finally {
      resetChatProvider();
    }
  });
});
