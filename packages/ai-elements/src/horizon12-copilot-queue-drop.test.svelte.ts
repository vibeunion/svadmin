import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopilotConversationsDrawer from './components/CopilotConversationsDrawer.svelte';
import { PromptInput } from './components/prompt-input/index.js';
import type { ChatMessage } from '@svadmin/core';
import {
  createQueuedChatController,
  groupCopilotConversations,
  matchCopilotSessionShortcut,
  type CopilotConversationSession,
} from './index.js';

afterEach(() => cleanup());

describe('Horizon-12 P2 (h12-8 & h12-9): Collapsible conversation groups, queueRequest promote/withdraw & external drop container', () => {
  it('groups sessions into Today / Yesterday / Previous 7 Days / Older, collapses buckets, and fires Cmd+K & Alt+1..9 shortcuts', async () => {
    const now = 1_760_000_000_000;
    const dayMs = 86_400_000;
    const sessions: CopilotConversationSession[] = [
      { id: 's-today', title: 'Today Triage', createdAt: now - 1000, updatedAt: now - 1000, turns: [] },
      { id: 's-yday', title: 'Yesterday Audit', createdAt: now - 1.4 * dayMs, updatedAt: now - 1.4 * dayMs, turns: [] },
      { id: 's-week', title: 'Weekly Forecast', createdAt: now - 4 * dayMs, updatedAt: now - 4 * dayMs, turns: [] },
      { id: 's-old', title: 'Q1 Postmortem', createdAt: now - 18 * dayMs, updatedAt: now - 18 * dayMs, turns: [] },
    ];

    const grouped = groupCopilotConversations(sessions, { groupBy: 'date', nowMs: now });
    expect(grouped.map((g) => g.key)).toEqual(['today', 'yesterday', 'week', 'older']);
    expect(grouped[1]?.label).toBe('Yesterday');

    // Configurable Cmd/Ctrl+K new_session option + Cmd+Shift+K
    expect(
      matchCopilotSessionShortcut(
        { key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false },
        sessions,
        { cmdKAction: 'new_session' },
      ),
    ).toEqual({ type: 'new_session' });
    expect(
      matchCopilotSessionShortcut(
        { key: 'K', metaKey: false, ctrlKey: true, altKey: false, shiftKey: true },
        sessions,
      ),
    ).toEqual({ type: 'new_session' });

    const onSelectSession = vi.fn();
    const onNewSession = vi.fn();
    const onDeleteSession = vi.fn();

    render(CopilotConversationsDrawer, {
      props: {
        sessions,
        activeSessionId: 's-today',
        nowMs: now,
        onSelectSession,
        onNewSession,
        onDeleteSession,
      },
    });

    const drawer = screen.getByTestId('copilot-conversations-drawer');
    const ydayToggle = screen.getByTestId('copilot-group-toggle-yesterday');
    expect(ydayToggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('copilot-session-item-s-yday')).toBeTruthy();

    // Collapse Yesterday bucket
    await fireEvent.click(ydayToggle);
    expect(ydayToggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('copilot-session-item-s-yday')).toBeNull();

    // Cmd/Ctrl+K inside drawer creates a new conversation
    await fireEvent.keyDown(drawer, { key: 'k', metaKey: true });
    expect(onNewSession).toHaveBeenCalledTimes(1);

    // Alt+3 switches directly to the 3rd ordered session
    await fireEvent.keyDown(drawer, { key: '3', altKey: true });
    expect(onSelectSession).toHaveBeenCalledWith('s-week');
  });

  it('queues pending messages via queueRequest during active streaming and supports withdraw & promoteQueued (Send Now)', async () => {
    const executionOrder: string[] = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const msg = (text: string): ChatMessage => ({
      id: text,
      role: 'user',
      parts: [{ type: 'text', text }],
      status: 'complete',
      createdAt: Date.now(),
    });

    const controller = createQueuedChatController({
      provider: {
        async *sendMessage(messages, opts) {
          const part = messages[0]?.parts[0];
          const text = part?.type === 'text' ? part.text : '';
          executionOrder.push(`start:${text}`);
          if (text === 'req-1') {
            await Promise.race([
              firstGate,
              new Promise<void>((resolve) => {
                opts?.signal?.addEventListener('abort', () => resolve(), { once: true });
              }),
            ]);
            if (opts?.signal?.aborted) {
              executionOrder.push('aborted:req-1');
              return;
            }
          }
          yield `done:${text}`;
        },
      },
    });

    const h1 = controller.queueRequest([msg('req-1')], { label: 'First slow stream' });
    const h2 = controller.queueRequest([msg('req-2')], { label: 'Second withdrawn' });
    const h3 = controller.queueRequest([msg('req-3')], { label: 'Third promoted' });

    expect(controller.getSnapshot().status).toBe('draining');
    expect(controller.getSnapshot().queuedItems.map((i) => i.label)).toEqual([
      'Second withdrawn',
      'Third promoted',
    ]);

    // Withdraw req-2 before it executes
    expect(controller.cancelQueued(h2.requestId)).toBe(true);
    expect(await h2.result).toEqual([]);

    // Promote req-3 with interruptActive=true -> aborts req-1 and immediately runs req-3
    expect(h3.promote({ interruptActive: true })).toBe(true);
    releaseFirst();

    const [, r3] = await Promise.all([h1.result, h3.result]);
    expect(r3).toEqual([{ type: 'text', text: 'done:req-3' }]);
    expect(executionOrder).toContain('aborted:req-1');
    expect(executionOrder).toContain('start:req-3');
  });

  it('ingests external container drop and paste files via PromptInput getDropContainer into FileCard items', async () => {
    const externalShell = document.createElement('div');
    document.body.appendChild(externalShell);

    const onAttachmentAdd = vi.fn();
    render(PromptInput, {
      props: {
        getDropContainer: () => externalShell,
        onattachmentadd: onAttachmentAdd,
      },
    });

    const csvFile = new File(['id,amount\n1,420'], 'revenue-q4.csv', { type: 'text/csv' });
    const dropEvt = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(dropEvt, 'dataTransfer', {
      value: { files: [csvFile], types: ['Files'] },
    });
    externalShell.dispatchEvent(dropEvt);

    await waitFor(() => {
      expect(onAttachmentAdd).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('prompt-input-file-tray')).toBeTruthy();
      expect(screen.getByTestId('svadmin-file-card')).toBeTruthy();
      expect(screen.getByTestId('file-card-name').textContent).toBe('revenue-q4.csv');
    });

    // External clipboard paste on container also appends a FileCard
    const jsonFile = new File(['{"ok":true}'], 'trace.json', { type: 'application/json' });
    const pasteEvt = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(pasteEvt, 'clipboardData', {
      value: { files: [jsonFile] },
    });
    externalShell.dispatchEvent(pasteEvt);

    await waitFor(() => {
      expect(screen.getAllByTestId('svadmin-file-card')).toHaveLength(2);
    });

    externalShell.remove();
  });
});
