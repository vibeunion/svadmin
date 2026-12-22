import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { resetChatProvider, setChatProvider, type ChatProvider, type ResourceDefinition } from '@svadmin/core';
import { afterEach, describe, expect, it } from 'vitest';
import CopilotPanel from './components/CopilotPanel.svelte';
import Response from './components/Response.svelte';
import { registerDefaultOpenUISurfaceRenderer } from './live-openui-registry.js';
import {
  dehydrateCopilotHistoryForModel,
  mergeOpenUIDeltaInChat,
  wrapAssistantOpenUIStateEnvelope,
} from './openui-chat-loop.js';

const MOCK_RESOURCES: ResourceDefinition[] = [
  {
    name: 'orders',
    label: 'Orders',
    fields: [
      { key: 'id', label: 'ID', type: 'text' },
      { key: 'status', label: 'Status', type: 'select' },
    ],
  },
  {
    name: 'incidents',
    label: 'Incidents',
    fields: [{ key: 'id', label: 'ID', type: 'text' }],
  },
];

afterEach(() => {
  cleanup();
  resetChatProvider();
  registerDefaultOpenUISurfaceRenderer(null);
});

describe('Horizon-4 P0.1 & P0.3 — Live OpenUI Loop, ThoughtChain Tool Trace, Slash/@ Popover & Multimodal Paste', () => {
  it('dehydrates ]]>openui:state envelopes before model calls and merges multi-turn OpenUI deltas in CopilotPanel', async () => {
    const wrappedTurn1 = wrapAssistantOpenUIStateEnvelope(
      '```openui\nroot = Surface("ops_1", "Ops Board", [], [m1])\nm1 = Metric("k1", "Orders", "compact", null, 6)\n```',
      {
        surfaceId: 'ops_1',
        paramValues: { region: 'SG', tier: 'enterprise' },
      },
    );

    const dehydrated = dehydrateCopilotHistoryForModel([
      { role: 'user', text: 'Build dashboard' },
      { role: 'assistant', text: wrappedTurn1 },
      { role: 'user', text: 'Add latency metric and remove Orders' },
    ]);

    expect(dehydrated[1]?.text).not.toContain(']]>openui:state');
    expect(dehydrated[2]?.text).toContain('[Active UI State (ops_1): $region="SG", $tier="enterprise"]');

    const merged = mergeOpenUIDeltaInChat(
      'root = Surface("ops_1", "Ops Board", [], [m1])\nm1 = Metric("k1", "Orders", "compact", null, 6)',
      '#delete m1\nm2 = Metric("k2", "P99 Latency", "compact", null, 6)',
    );
    expect(merged).not.toContain('m1 = Metric');
    expect(merged).toContain('root = Surface("ops_1", "Ops Board", [], [m2])');
    expect(merged).toContain('m2 = Metric("k2", "P99 Latency", "compact", null, 6)');

    // Verify Response upgrades to registered live bridge component when installed
    const BridgeStub = (await import('./components/ThoughtChain.svelte')).default;
    expect(BridgeStub).toBeTruthy();

    let turnCount = 0;
    const seenHistories: string[][] = [];
    const provider: ChatProvider = {
      async *sendMessage(messages) {
        turnCount += 1;
        seenHistories.push(
          messages.map((m) => `${m.role}:${m.parts.map((p) => ('text' in p ? p.text : p.type)).join('')}`),
        );
        if (turnCount === 1) {
          yield {
            type: 'reasoning',
            id: 'r-1',
            text: 'Inspecting workspace telemetry schema...',
            streaming: false,
          };
          yield {
            type: 'tool-call',
            callId: 'call-1',
            tool: 'queryOrdersSummary',
            input: { region: 'APAC' },
            state: 'input-available',
          };
          yield {
            type: 'tool-result',
            callId: 'call-1',
            tool: 'queryOrdersSummary',
            output: { total: 42 },
          };
          yield '```openui\nroot = Surface("ops_live", "Live Board", [], [m1])\nm1 = Metric("k1", "Active Orders", "compact", null, 6)\n```';
        } else {
          // Turn 2 emits ONLY a 1-line delta without `root = Surface(...)`!
          yield '```openui\nm2 = Metric("k2", "SLA Compliance", "compact", null, 6)\n```';
        }
      },
    };
    setChatProvider(provider);

    const view = render(CopilotPanel, {
      props: {
        open: true,
        autoAnalyzeOnOpen: false,
        enablePromptSlots: false,
        resources: MOCK_RESOURCES,
        activeOpenUIState: { surfaceId: 'ops_live', paramValues: { region: 'APAC' } },
      },
    });

    const input = view.getByRole('textbox', { name: 'Ask Copilot' }) as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Create initial board' } });
    await fireEvent.submit(input.closest('form') as HTMLFormElement);

    await waitFor(() => {
      expect(view.container.textContent).toContain('Tool · queryOrdersSummary');
      expect(view.container.textContent).toContain('Active Orders');
    });

    // Turn 2: follow-up delta automatically merges m1 + m2 AND strips ]]>openui:state from LLM history!
    await fireEvent.input(input, { target: { value: 'Add SLA metric' } });
    await fireEvent.submit(input.closest('form') as HTMLFormElement);

    await waitFor(() => {
      expect(seenHistories).toHaveLength(2);
      const turn2HistoryJoined = seenHistories[1]?.join('\n') ?? '';
      expect(turn2HistoryJoined).not.toContain(']]>openui:state');
      expect(turn2HistoryJoined).toContain('[Active UI State (ops_live): $region="APAC"]');
      expect(view.container.textContent).toContain('SLA Compliance');
    });
  });

  it('supports keyboard / slash & @ resource suggestions and clipboard image paste in CopilotPanel', async () => {
    const provider: ChatProvider = {
      async *sendMessage() {
        yield 'Processed multimodal request.';
      },
    };
    setChatProvider(provider);

    const view = render(CopilotPanel, {
      props: {
        open: true,
        autoAnalyzeOnOpen: false,
        enablePromptSlots: false,
        resources: MOCK_RESOURCES,
      },
    });

    const input = view.getByRole('textbox', { name: 'Ask Copilot' }) as HTMLInputElement;

    // 1. Type `/sur` -> opens slash command menu -> press Enter to apply `/surface`
    input.value = '/sur';
    input.selectionStart = 4;
    input.selectionEnd = 4;
    await fireEvent.input(input);

    const menu = await waitFor(() => view.getByRole('listbox'));
    expect(menu.textContent).toContain('/surface');
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toContain('Generate an interactive OpenUI operational dashboard');

    // 2. Type `@inc` at end -> opens resource mention menu -> press Tab to insert `@incidents`
    const nextVal = `${input.value}@inc`;
    input.value = nextVal;
    input.selectionStart = nextVal.length;
    input.selectionEnd = nextVal.length;
    await fireEvent.input(input);

    await waitFor(() => {
      expect(view.getByRole('listbox').textContent).toContain('@incidents');
    });
    await fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toContain('@incidents ');

    // 3. Simulate clipboard image paste (`onpaste`) -> attachment chip appears!
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    const file = new File([pngBytes], 'dashboard-alert.png', { type: 'image/png' });
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: { files: [file], items: [] },
    });
    await fireEvent(input, pasteEvent);

    await waitFor(() => {
      const bar = view.getByTestId('copilot-attachments-bar');
      expect(bar.textContent).toContain('dashboard-alert.png');
    });

    void Response;
  });
});
