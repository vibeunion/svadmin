import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopilotPromptPlaybook from './components/CopilotPromptPlaybook.svelte';
import CopilotReferenceDrawer from './components/CopilotReferenceDrawer.svelte';
import ThoughtChain from './components/ThoughtChain.svelte';
import {
  createStreamRequest,
  type StreamRequestTelemetryMetrics,
} from './stream-request.js';
import {
  createThoughtChainTracker,
  groupThoughtChainTopology,
} from './thought-chain.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-9 P2 Agentic DAG, Multimodal Reference Drawer & Stream Telemetry (h9-9)', () => {
  it('groups concurrent tool calls into parallel DAG fan-out stages and tracks abort & retry counts', () => {
    let clock = 1000;
    const tracker = createThoughtChainTracker({ now: () => clock });

    tracker.observeAgentEvent({
      type: 'reasoning',
      content: 'Planning parallel lookups...',
      streaming: true,
    });
    clock = 1120;
    tracker.observeAgentEvent({
      type: 'tool_call',
      callId: 'call-orders',
      tool: 'queryOrders',
      args: { limit: 20 },
    });
    clock = 1130;
    tracker.observeAgentEvent({
      type: 'tool_call',
      callId: 'call-metrics',
      tool: 'queryLatency',
      args: { window: '1h' },
    });

    const runningNodes = tracker.getNodes();
    const stages = groupThoughtChainTopology(runningNodes);
    expect(stages).toHaveLength(2);
    expect(stages[0]?.kind).toBe('single');
    expect(stages[1]?.kind).toBe('parallel');
    if (stages[1]?.kind === 'parallel') {
      expect(stages[1].nodes.map((n) => n.key)).toEqual(['call-orders', 'call-metrics']);
      expect(stages[1].parentIds).toEqual(['reasoning-1']);
    }

    clock = 1400;
    tracker.abortStep('call-metrics', 'Upstream cancelled');
    expect(tracker.getNodes().find((n) => n.key === 'call-metrics')?.status).toBe('abort');

    clock = 1500;
    tracker.retryStep('call-metrics');
    const retried = tracker.getNodes().find((n) => n.key === 'call-metrics');
    expect(retried?.status).toBe('running');
    expect(retried?.retryCount).toBe(1);
  });

  it('ThoughtChain renders parallel DAG lanes, destroyOnCollapse unmounting, and per-node retry button', async () => {
    const onRetry = vi.fn();
    const view = render(ThoughtChain, {
      props: {
        title: 'Execution DAG',
        destroyOnCollapse: true,
        onRetry,
        items: [
          {
            key: 'plan-1',
            title: 'Plan Query',
            status: 'success',
            durationMs: 90,
            output: { steps: 2 },
          },
          {
            key: 'tool-a',
            title: 'Tool · fetchInventory',
            status: 'success',
            parallelGroup: 'pg-1',
            parentIds: ['plan-1'],
            durationMs: 210,
            input: { sku: 'A-100' },
          },
          {
            key: 'tool-b',
            title: 'Tool · fetchPricing',
            status: 'abort',
            parallelGroup: 'pg-1',
            parentIds: ['plan-1'],
            durationMs: 180,
            error: 'Stream aborted by operator',
          },
        ],
      },
    });

    const parallelStage = view.container.querySelector('[data-thought-parallel-group="pg-1"]');
    expect(parallelStage).not.toBeNull();
    expect(parallelStage?.getAttribute('data-parallel-count')).toBe('2');

    expect(view.container.querySelector('[data-testid="thought-details-plan-1"]')).toBeNull();
    const toggleBtn = view.container.querySelector('[data-thought-toggle="plan-1"]') as HTMLButtonElement;
    await fireEvent.click(toggleBtn);
    expect(view.container.querySelector('[data-testid="thought-details-plan-1"]')).not.toBeNull();
    await fireEvent.click(toggleBtn);
    expect(view.container.querySelector('[data-testid="thought-details-plan-1"]')).toBeNull();

    const retryBtn = view.container.querySelector('[data-thought-retry="tool-b"]') as HTMLButtonElement;
    expect(retryBtn).not.toBeNull();
    await fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry.mock.calls[0]?.[0]?.key).toBe('tool-b');
  });

  it('CopilotReferenceDrawer collapses/expands context pills and CopilotPromptPlaybook switches hierarchical groups', async () => {
    const onRemoveReference = vi.fn();
    const onIngestFiles = vi.fn();
    const refView = render(CopilotReferenceDrawer, {
      props: {
        open: true,
        currentResource: 'orders',
        selectedRecordId: 'ORD-8891',
        references: [
          { id: 'ref-1', title: 'SLA Breach Row #12', snippet: 'p99 = 1420ms' },
        ],
        onRemoveReference,
        onIngestFiles,
      },
    });

    expect(refView.container.querySelector('[data-reference-record="ORD-8891"]')).not.toBeNull();
    expect(refView.container.querySelector('[data-copilot-reference="ref-1"]')).not.toBeNull();

    const dropTarget = refView.container.querySelector('[data-testid="copilot-reference-drawer"]') as HTMLElement;
    const csvFile = new File(['a,b\n1,2'], 'metrics.csv', { type: 'text/csv' });
    await fireEvent.drop(dropTarget, { dataTransfer: { files: [csvFile] } });
    expect(onIngestFiles).toHaveBeenCalledWith([csvFile]);

    const toggle = refView.container.querySelector('[data-testid="copilot-reference-toggle"]') as HTMLButtonElement;
    await fireEvent.click(toggle);
    expect(refView.container.querySelector('[data-testid="copilot-reference-body"]')).toBeNull();

    const onSelectPrompt = vi.fn();
    const playbook = render(CopilotPromptPlaybook, {
      props: {
        onSelectPrompt,
        groups: [
          {
            key: 'diag',
            label: '异常诊断',
            badge: '2',
            children: [
              { key: 'slow-sql', label: '慢查询归因', prompt: 'Analyze top slow SQL queries' },
            ],
          },
          {
            key: 'gov',
            label: '数据治理',
            children: [
              { key: 'reconcile', label: '账务对账巡检', prompt: 'Run ledger reconciliation check' },
            ],
          },
        ],
      },
    });

    await fireEvent.click(playbook.container.querySelector('[data-playbook-group="gov"]') as HTMLButtonElement);
    await fireEvent.click(playbook.container.querySelector('[data-playbook-item="reconcile"]') as HTMLButtonElement);
    expect(onSelectPrompt).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'reconcile', prompt: 'Run ledger reconciliation check' }),
    );
  });

  it('createStreamRequest injects W3C traceparent and reports accurate TTFT & tokensPerSec telemetry', async () => {
    let fakeNow = 5000;
    const telemetrySnapshots: StreamRequestTelemetryMetrics[] = [];
    let capturedTraceHeader = '';

    const encoder = new TextEncoder();
    const mockFetch: typeof fetch = vi.fn(async (_input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      capturedTraceHeader = headers['traceparent'] ?? '';
      fakeNow = 5120; // HTTP headers + first frame arrive at +120ms
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode('id: evt-1\ndata: Hello enterprise world!\n\n'));
          controller.enqueue(encoder.encode('id: evt-2\ndata: Completed diagnostics report.\n\n'));
          controller.close();
        },
      });
      return new Response(stream, { status: 200 });
    });

    const handle = createStreamRequest({
      url: '/api/agent/stream',
      fetchImpl: mockFetch,
      now: () => fakeNow,
      estimateChunkTokens: () => 25,
      onChunk: (frame) => {
        if (frame.id === 'evt-1') {
          fakeNow = 5620; // +500ms generation window after first chunk
        }
      },
      onTelemetry: (m) => telemetrySnapshots.push(m),
    });

    const chunks = await handle.chunks;
    expect(chunks).toHaveLength(2);
    expect(capturedTraceHeader).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/u);
    expect(telemetrySnapshots.length).toBeGreaterThanOrEqual(2);

    const firstSnap = telemetrySnapshots[0];
    expect(firstSnap?.ttftMs).toBe(120);
    expect(firstSnap?.status).toBe('streaming');

    const finalSnap = handle.getTelemetry();
    expect(finalSnap.status).toBe('completed');
    expect(finalSnap.ttftMs).toBe(120);
    expect(finalSnap.durationMs).toBe(620);
    expect(finalSnap.estimatedTokens).toBe(50);
    // 50 tokens over (5620 - 5120 = 500ms) => 100 tokens/sec
    expect(finalSnap.tokensPerSec).toBe(100);
    expect(finalSnap.traceparent).toBe(capturedTraceHeader);
  });
});
