import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { resetChatProvider, setChatProvider, type ChatProvider } from '@svadmin/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopilotPanel from './components/CopilotPanel.svelte';
import CopilotTurnItem, { type CopilotBranchedTurn } from './components/CopilotTurnItem.svelte';
import InferenceMetricsBar from './components/InferenceMetricsBar.svelte';
import {
  adaptVendorChatStream,
  createCopilotBranchArtifactController,
  createInferenceTelemetryTracker,
  createUnifiedVendorStreamParser,
  detectVendorChunkFormat,
  extractStreamedArtifactsFromTurns,
  type NormalizedVendorStreamEvent,
  type VendorProtocol,
} from './index.js';

afterEach(() => {
  cleanup();
  resetChatProvider();
});

function sse(lines: readonly string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const payload = lines.map((line) => `${line}\n\n`).join('');
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(payload));
      controller.close();
    },
  });
}

function turn(id: string, prompt: string, text: string, status: CopilotBranchedTurn['branches'][number]['status'] = 'complete'): CopilotBranchedTurn {
  return {
    id,
    attachments: [],
    activeBranchIndex: 0,
    branches: [
      {
        branchId: `${id}-b1`,
        requestId: `${id}-r1`,
        prompt,
        text,
        status,
      },
    ],
  };
}

describe('Horizon-14 Lane 3 h14-7: mainline branching + ArtifactWorkspace bridge', () => {
  it('forks an earlier edited turn without losing original downstream turns and extracts v1 -> v2 artifacts with previousSource', () => {
    const codeV1 = ['```tsx title="MetricCard.tsx"', 'export const MetricCard = () => <div>v1</div>;', '```'].join('\n');
    const codeV2 = ['```tsx title="MetricCard.tsx"', 'export const MetricCard = () => <div>v2</div>;', '```'].join('\n');
    const turns = [
      turn('t1', 'Build metric card', `Here is the component\n${codeV1}`),
      turn('t2', 'Add sparkline', 'Added sparkline to the card.'),
      turn('t3', 'Polish styling', 'Polished spacing and colors.'),
    ];

    const generated: string[] = [];
    const controller = createCopilotBranchArtifactController({
      turns,
      now: () => 1_700_000_000_000,
      onAssistantGenerate: (request) => {
        generated.push(`${request.turnId}:${request.prompt}`);
      },
    });

    expect(controller.getActiveTranscript().map((item) => item.id)).toEqual(['t1', 't2', 't3']);

    const fork = controller.forkTurnOnEdit('t1', 'Build metric card with delta badge');
    expect(fork.parentTurnId).toBeNull();
    expect(fork.siblingStatus.totalSiblings).toBe(2);
    expect(fork.siblingStatus.currentIndex).toBe(1);
    expect(fork.turns.map((item) => item.id)).toEqual(['t1', 't2', 't3']);
    expect(fork.turn.branches).toHaveLength(2);
    expect(fork.turn.branches[0]?.prompt).toBe('Build metric card');
    expect(fork.turn.branches[0]?.text).toContain('MetricCard.tsx');
    expect(fork.turn.branches[1]?.prompt).toBe('Build metric card with delta badge');
    expect(fork.turn.branches[1]?.status).toBe('streaming');
    expect(generated).toEqual(['t1:Build metric card with delta badge']);
    // Original downstream turns remain stored in the turn array and in the branch tree.
    expect(fork.turns.map((item) => item.branches[0]?.prompt)).toEqual([
      'Build metric card',
      'Add sparkline',
      'Polish styling',
    ]);

    // Switch back to original sibling restores the original active transcript path t1 -> t2 -> t3.
    const back = controller.switchBranchSibling('t1', 'previous');
    expect(back.activeLeafId).toBe('t3');
    expect(back.activeBranchIndex).toBe(0);
    expect(controller.getActiveTranscript().map((item) => item.id)).toEqual(['t1', 't2', 't3']);

    // Toggle forward returns to the forked sibling branch.
    const forward = controller.switchBranchSibling('t1', 'next');
    expect(forward.activeBranchIndex).toBe(1);
    expect(controller.getActiveTranscript().map((item) => item.id)).toEqual([fork.forkTurnId]);

    // Editing the earlier prompt again and changing artifact source produces v2 with automatic previousSource.
    const withV2 = [turn('t1', 'Build metric card', `Updated component\n${codeV2}`)];
    const artifacts = extractStreamedArtifactsFromTurns([...turns.slice(0, 1), ...withV2]);
    const metricVersions = artifacts.filter((item) => item.title === 'MetricCard.tsx');
    expect(metricVersions.map((item) => item.version)).toEqual([1, 2]);
    expect(metricVersions[0]?.source).toContain('v1');
    expect(metricVersions[0]?.previousSource).toBeUndefined();
    expect(metricVersions[1]?.source).toContain('v2');
    expect(metricVersions[1]?.previousSource).toBe(metricVersions[0]?.source);

    // OpenUI fences + standalone HTML previews are extracted alongside code fences.
    const mixed = extractStreamedArtifactsFromTurns([
      turn(
        'm1',
        'Build surface',
        [
          '```openui',
          'root = Surface("ops", "Ops", [], [])',
          '```',
          '<html><body><h1>Standalone Preview</h1></body></html>',
        ].join('\n'),
      ),
    ]);
    expect(mixed.some((item) => item.kind === 'openui')).toBe(true);
    expect(mixed.some((item) => item.kind === 'html' && item.source.includes('Standalone Preview'))).toBe(true);
    expect(controller.getArtifacts().length).toBeGreaterThan(0);
  });

  it('supports inline editable prompt submit and Open in Studio trigger in CopilotTurnItem', async () => {
    const onEditPromptSubmit = vi.fn();
    const onOpenArtifactStudio = vi.fn();
    render(CopilotTurnItem, {
      props: {
        turn: turn(
          'turn-art',
          'Create widget',
          ['Here you go:', '```tsx title="Widget.tsx"', 'export const Widget = () => <span>ok</span>;', '```'].join('\n'),
        ),
        editablePrompt: true,
        enableTurnBranching: true,
        enableArtifactStudio: true,
        onEditPromptSubmit,
        onOpenArtifactStudio,
      },
    });

    const studioChip = screen.getByTestId('copilot-open-artifact-studio');
    expect(studioChip.textContent).toContain('Open in Studio');
    await fireEvent.click(studioChip);
    expect(onOpenArtifactStudio).toHaveBeenCalledWith(
      expect.objectContaining({ turnId: 'turn-art', selectedArtifactId: expect.any(String) }),
    );

    await fireEvent.click(screen.getByTestId('copilot-edit-turn'));
    const input = screen.getByLabelText('Edit message prompt') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Create widget with chart' } });
    await fireEvent.click(screen.getByLabelText('Confirm edit'));
    expect(onEditPromptSubmit).toHaveBeenCalledWith('turn-art', 'Create widget with chart');
  });

  it('opens the ArtifactWorkspace dock from CopilotPanel and forwards inline edits through onEditTurn', async () => {
    const provider: ChatProvider = {
      async *sendMessage() {
        yield 'noop';
      },
    };
    setChatProvider(provider);
    const onEditTurn = vi.fn();
    const initialTurns: CopilotBranchedTurn[] = [
      turn(
        'turn-1',
        'Generate dashboard code',
        ['```tsx title="Dashboard.tsx"', 'export default function Dashboard() { return null; }', '```'].join('\n'),
      ),
    ];

    const view = render(CopilotPanel, {
      props: {
        open: true,
        autoAnalyzeOnOpen: false,
        enablePromptSlots: false,
        enableVoiceInput: false,
        initialTurns,
        onEditTurn,
      },
    });

    await waitFor(() => expect(view.getByTestId('copilot-open-artifact-studio')).toBeTruthy());
    await fireEvent.click(view.getByTestId('copilot-open-artifact-studio'));
    await waitFor(() => expect(view.getByTestId('artifact-workspace')).toBeTruthy());
    expect(view.getByTestId('artifact-studio')).toBeTruthy();
    expect(view.container.textContent).toContain('Dashboard.tsx');

    await fireEvent.click(view.getByTestId('copilot-edit-turn'));
    const editInput = view.getByLabelText('Edit message prompt') as HTMLInputElement;
    await fireEvent.input(editInput, { target: { value: 'Generate dashboard code with filters' } });
    await fireEvent.click(view.getByLabelText('Confirm edit'));
    expect(onEditTurn).toHaveBeenCalledWith('turn-1', 'Generate dashboard code with filters');
  });
});

const VENDOR_CASES: readonly {
  vendor: VendorProtocol;
  model: string;
  lines: readonly string[];
  expectedReasoningTokens: number;
  expectsToolDelta?: boolean;
}[] = [
  {
    vendor: 'openai-responses',
    model: 'gpt-4o',
    expectedReasoningTokens: 120,
    lines: [
      'data: {"type":"response.created","response":{"model":"gpt-4o"}}',
      'data: {"type":"response.reasoning_summary_text.delta","delta":"Plan the answer"}',
      'data: {"type":"response.output_text.delta","delta":"Hello"}',
      'data: {"type":"response.output_text.delta","delta":" world"}',
      'data: {"type":"response.completed","response":{"model":"gpt-4o","usage":{"input_tokens":1000,"output_tokens":420,"input_tokens_details":{"cached_tokens":780},"output_tokens_details":{"reasoning_tokens":120}}}}',
      'data: [DONE]',
    ],
  },
  {
    vendor: 'anthropic',
    model: 'claude-3-7-sonnet',
    expectedReasoningTokens: 0,
    lines: [
      'data: {"type":"message_start","message":{"model":"claude-3-7-sonnet","usage":{"input_tokens":1000,"cache_read_input_tokens":780}}}',
      'data: {"type":"content_block_start","index":0,"content_block":{"type":"thinking"}}',
      'data: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"Reasoning trace"}}',
      'data: {"type":"content_block_start","index":1,"content_block":{"type":"text"}}',
      'data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"Hello from Anthropic"}}',
      'data: {"type":"content_block_start","index":2,"content_block":{"type":"tool_use","id":"toolu_1","name":"lookup"}}',
      'data: {"type":"content_block_delta","index":2,"delta":{"type":"input_json_delta","partial_json":"{\\"q\\":1}"}}',
      'data: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":420}}',
      'data: {"type":"message_stop"}',
    ],
    expectsToolDelta: true,
  },
  {
    vendor: 'gemini',
    model: 'gemini-2.5-pro',
    expectedReasoningTokens: 80,
    lines: [
      'data: {"candidates":[{"content":{"parts":[{"thought":true,"text":"Gemini thought"},{"text":"Hello from Gemini"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":1000,"candidatesTokenCount":420,"thoughtsTokenCount":80,"cachedContentTokenCount":780},"modelVersion":"gemini-2.5-pro"}',
    ],
  },
  {
    vendor: 'deepseek',
    model: 'deepseek-reasoner',
    expectedReasoningTokens: 0,
    lines: [
      'data: {"model":"deepseek-reasoner","choices":[{"delta":{"reasoning_content":"DeepSeek thought"}}]}',
      'data: {"model":"deepseek-reasoner","choices":[{"delta":{"content":"Hello from DeepSeek"}}]}',
      'data: {"model":"deepseek-reasoner","choices":[],"usage":{"prompt_tokens":1000,"completion_tokens":420,"prompt_cache_hit_tokens":780}}',
      'data: [DONE]',
    ],
  },
  {
    vendor: 'ag-ui',
    model: 'ag-ui-agent',
    expectedReasoningTokens: 0,
    expectsToolDelta: true,
    lines: [
      'data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"m1","delta":"Hello from AG-UI"}',
      'data: {"type":"TOOL_CALL_START","toolCallId":"call_1","toolCallName":"lookup"}',
      'data: {"type":"TOOL_CALL_ARGS","toolCallId":"call_1","delta":"{\\"q\\":1}"}',
      'data: {"type":"RUN_FINISHED","usage":{"inputTokens":1000,"outputTokens":420,"cachedInputTokens":780}}',
    ],
  },
];

describe('Horizon-14 Lane 3 h14-8: multi-vendor streaming protocol adapter + telemetry', () => {
  it('detects vendor chunk formats and normalizes incremental SSE parser chunks', () => {
    expect(detectVendorChunkFormat({ type: 'response.output_text.delta', delta: 'x' })).toBe('openai-responses');
    expect(detectVendorChunkFormat({ type: 'content_block_delta', delta: {} })).toBe('anthropic');
    expect(detectVendorChunkFormat({ candidates: [] })).toBe('gemini');
    expect(detectVendorChunkFormat({ choices: [{ delta: { reasoning_content: 'x' } }] })).toBe('deepseek');
    expect(detectVendorChunkFormat({ type: 'TEXT_MESSAGE_CONTENT', delta: 'x' })).toBe('ag-ui');

    const parser = createUnifiedVendorStreamParser('auto');
    const events: NormalizedVendorStreamEvent[] = [];
    events.push(...parser.feed('data: {"type":"TEXT_MESSAGE_CONTENT","delta":"Hi"}\n\n'));
    events.push(...parser.feed('data: {"type":"RUN_FINISHED"}\n\n'));
    expect(events.map((event) => event.type)).toEqual(['text_delta', 'done']);
    expect(events[0]?.delta).toBe('Hi');
  });

  for (const testCase of VENDOR_CASES) {
    it(`streams ${testCase.vendor} SSE into canonical events and computes TTFT/TPS/cache/cost telemetry`, async () => {
      const events: NormalizedVendorStreamEvent[] = [];
      let clock = 1000;
      const tracker = createInferenceTelemetryTracker(
        { '*': { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.5 } },
        { startedAtMs: 1000, now: () => clock },
      );

      for await (const event of adaptVendorChatStream(sse(testCase.lines), { vendor: testCase.vendor })) {
        events.push(event);
        if (event.type === 'text_delta' || event.type === 'reasoning_delta' || event.type === 'tool_call_delta') {
          if (clock === 1000) clock = 1180;
        }
        tracker.recordEvent(event);
      }
      clock = 2080; // totalDurationMs = 1080ms
      const final = tracker.finish();

      const types = events.map((event) => event.type);
      expect(types).toContain('text_delta');
      expect(types[types.length - 1]).toBe('done');
      expect(types).toContain('usage');
      if (testCase.expectsToolDelta) expect(types).toContain('tool_call_delta');
      if (testCase.vendor !== 'ag-ui') {
        expect(types).toContain('reasoning_delta');
      }
      const text = events
        .filter((event) => event.type === 'text_delta')
        .map((event) => event.delta ?? '')
        .join('');
      expect(text.length).toBeGreaterThan(0);

      expect(final.ttftMs).toBe(180);
      expect(final.totalDurationMs).toBe(1080);
      expect(final.inputTokens).toBe(1000);
      expect(final.outputTokens).toBe(420);
      expect(final.reasoningTokens).toBe(testCase.expectedReasoningTokens);
      expect(final.cachedInputTokens).toBe(780);
      expect(final.cacheHitRate).toBeCloseTo(0.78, 5);
      expect(final.tokensPerSecond).toBeCloseTo((420 / 1080) * 1000, 1);
      // (220 uncached * $2 + 780 cached * $0.5 + 420 output * $10) / 1M = $0.00503
      expect(final.estimatedCostUsd).toBeCloseTo(0.00503, 6);
      expect(final.vendor).toBe(testCase.vendor);
    });
  }

  it('renders InferenceMetricsBar with accessible labels, cache hit pill and optional cost', () => {
    render(InferenceMetricsBar, {
      props: {
        telemetry: {
          ttftMs: 180,
          totalDurationMs: 6540,
          tokensPerSecond: 64.2,
          inputTokens: 1200,
          outputTokens: 420,
          reasoningTokens: 120,
          cachedInputTokens: 936,
          cacheHitRate: 0.78,
          estimatedCostUsd: 0.0024,
          vendor: 'anthropic',
          model: 'claude-3-7-sonnet',
        },
      },
    });
    const bar = screen.getByTestId('inference-metrics-bar');
    expect(bar.getAttribute('aria-label')).toContain('TTFT 180ms');
    expect(bar.getAttribute('aria-label')).toContain('Cache 78% hit');
    expect(screen.getByTestId('inference-metric-ttft').textContent).toContain('180ms');
    expect(screen.getByTestId('inference-metric-tps').textContent).toContain('64.2 tok/s');
    expect(screen.getByTestId('inference-metric-tokens').textContent).toContain('1.2k in / 420 out');
    expect(screen.getByTestId('inference-metric-cache').textContent).toContain('78% hit');
    expect(screen.getByTestId('inference-metric-cost').textContent).toContain('$0.0024');
  });
});
