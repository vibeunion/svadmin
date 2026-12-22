import { cleanup, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ThoughtChain from './components/ThoughtChain.svelte';
import {
  classifyStructuredToolOutput,
  computeVirtualizedTurnWindow,
  decoratePromptWithSkillAndSwitches,
  groupCopilotConversations,
  loadPersistedCopilotSessions,
  matchCopilotSessionShortcut,
  savePersistedCopilotSessions,
  shouldStickCopilotThreadToBottom,
  type CopilotConversationSession,
} from './index.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-5 P0.3 — Multi-Session Copilot Persistence, Tool Result Cards, Skill Pills & Virtualized Long Threads', () => {
  it('persists tenant-scoped Copilot sessions, sanitizes stale streaming states, groups by resource/date, and matches shortcuts', () => {
    const mockStore = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mockStore.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mockStore.set(k, v);
      },
    };

    const now = 1_760_000_000_000;
    const rawSessions: CopilotConversationSession[] = [
      {
        id: 'sess-orders',
        title: 'Audit overdue APAC orders',
        resource: 'orders',
        createdAt: now - 10_000,
        updatedAt: now - 5_000,
        turns: [
          {
            id: 't1',
            attachments: [],
            activeBranchIndex: 0,
            branches: [
              {
                branchId: 'b1',
                requestId: 'r1',
                prompt: 'Audit overdue APAC orders',
                text: 'Found 3 overdue orders.',
                // Stale in-flight stream must sanitize to 'cancelled' on reload
                status: 'streaming',
              },
            ],
          },
        ],
      },
      {
        id: 'sess-old',
        title: 'Historical Q3 reconciliation',
        resource: 'invoices',
        createdAt: now - 20 * 86_400_000,
        updatedAt: now - 15 * 86_400_000,
        turns: [],
      },
    ];

    savePersistedCopilotSessions('tenant-acme', rawSessions, storage);
    expect(loadPersistedCopilotSessions('tenant-other', storage)).toEqual([]);

    const reloaded = loadPersistedCopilotSessions('tenant-acme', storage);
    expect(reloaded).toHaveLength(2);
    expect(reloaded[0]?.turns[0]?.branches[0]?.status).toBe('cancelled');

    const byDate = groupCopilotConversations(reloaded, { groupBy: 'date', nowMs: now });
    expect(byDate.map((g) => g.key)).toEqual(['today', 'older']);

    const byRes = groupCopilotConversations(reloaded, {
      groupBy: 'resource',
      searchQuery: 'invoice',
      nowMs: now,
    });
    expect(byRes).toHaveLength(1);
    expect(byRes[0]?.key).toBe('invoices');

    expect(
      matchCopilotSessionShortcut(
        { key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false },
        reloaded,
      ),
    ).toEqual({ type: 'toggle_drawer' });
    expect(
      matchCopilotSessionShortcut(
        { key: '2', metaKey: false, ctrlKey: false, altKey: true, shiftKey: false },
        reloaded,
      ),
    ).toEqual({ type: 'select_session', sessionId: 'sess-old', index: 1 });
  });

  it('decorates prompts with active Skill pills and Switch toggles', () => {
    const decorated = decoratePromptWithSkillAndSwitches('Check latency spikes', {
      activeSkill: {
        id: 'openui',
        label: 'OpenUI Canvas',
        instruction: '[Skill: OpenUI]',
      },
      switches: [
        {
          id: 'strictReadOnly',
          label: 'Strict Read-Only',
          enabledInstruction: '[Mode: Read-Only]',
        },
      ],
      switchValues: { strictReadOnly: true },
    });
    expect(decorated).toBe('[Skill: OpenUI]\n[Mode: Read-Only]\nCheck latency spikes');
  });

  it('classifies and renders structured tool result cards (mini data tables, file cards, metrics) in ThoughtChain', async () => {
    const tableShape = classifyStructuredToolOutput({
      rows: [
        { id: 'ORD-1', status: 'shipped', amount: 420 },
        { id: 'ORD-2', status: 'pending', amount: 180 },
      ],
      total: 2,
    });
    expect(tableShape.kind).toBe('table');

    const fileShape = classifyStructuredToolOutput({
      fileName: 'q4-reconciliation.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      sizeBytes: 24576,
    });
    expect(fileShape.kind).toBe('file');

    const view = render(ThoughtChain, {
      props: {
        enableStructuredCards: true,
        defaultExpandedKeys: ['call-1'],
        items: [
          {
            key: 'call-1',
            title: 'Tool · queryOrders',
            status: 'success',
            durationMs: 38,
            output: {
              rows: [
                { id: 'ORD-1', amount: 420 },
                { id: 'ORD-2', amount: 180 },
              ],
              total: 2,
            },
          },
        ],
      },
    });

    await waitFor(() => {
      const tableCard = view.getByTestId('thought-structured-table-call-1');
      expect(tableCard.textContent).toContain('ORD-1');
      expect(tableCard.textContent).toContain('2 rows');
    });
  });

  it('windows 500+ long conversation turns dynamically with measured row heights and stick-to-bottom threshold', () => {
    const turns = Array.from({ length: 500 }, (_, i) => ({
      id: `turn-${i + 1}`,
      prompt: `Turn ${i + 1}`,
    }));
    const heights: Record<string, number> = {
      'turn-1': 200,
      'turn-2': 300,
    };

    const win = computeVirtualizedTurnWindow({
      turns,
      measuredHeights: heights,
      scrollTop: 15_000,
      viewportHeight: 600,
      estimatedTurnHeight: 150,
      overscanCount: 3,
      virtualizeThreshold: 40,
    });

    expect(win.virtualized).toBe(true);
    expect(win.visibleTurns.length).toBeLessThan(20);
    expect(win.topSpacerPx).toBeGreaterThan(10_000);
    expect(win.bottomSpacerPx).toBeGreaterThan(40_000);
    expect(shouldStickCopilotThreadToBottom(940, 1000, 50)).toBe(true);
    expect(shouldStickCopilotThreadToBottom(700, 1000, 50)).toBe(false);
  });
});
