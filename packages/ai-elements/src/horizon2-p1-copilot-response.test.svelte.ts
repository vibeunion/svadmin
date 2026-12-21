import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { resetChatProvider, setChatProvider, type ChatProvider } from '@svadmin/core';
import { afterEach, describe, expect, it } from 'vitest';
import CopilotPanel from './components/CopilotPanel.svelte';
import Response from './components/Response.svelte';

afterEach(() => {
  cleanup();
  resetChatProvider();
});

describe('Horizon-2 P1 — Response Fence Skeletons & Multi-Turn Queued CopilotPanel', () => {
  it('intercepts unclosed streaming visual/DSL fences into semantic skeleton cards in Response', () => {
    const view = render(Response, {
      props: {
        streaming: true,
        text: 'Revenue breakdown:\n```mermaid\ngraph TD\n  title Regional Flow\n  A --> B',
      },
    });

    const skeleton = view.getByTestId('streaming-fence-skeleton');
    expect(skeleton.getAttribute('data-streaming-fence-skeleton')).toBe('diagram');
    expect(skeleton.getAttribute('data-fence-language')).toBe('mermaid');
    expect(skeleton.textContent).toContain('Regional Flow');
    // Unclosed mermaid code is suppressed from flashing raw syntax
    expect(view.container.textContent).not.toContain('A --> B');

    // Once closed or streaming completes, skeleton disappears
    void view.rerender({
      streaming: false,
      text: 'Revenue breakdown:\n```mermaid\ngraph TD\n  A --> B\n```\nComplete.',
    });
    expect(view.queryByTestId('streaming-fence-skeleton')).toBeNull();
  });

  it('queues follow-up prompts during active streaming, fails over across providers, and shows approval diffs in CopilotPanel', async () => {
    let releaseFirstTurn: (() => void) | undefined;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirstTurn = resolve;
    });

    const primaryFailingProvider: ChatProvider = {
      sendMessage() {
        return {
          [Symbol.asyncIterator]() {
            return {
              async next() {
                throw new Error('Gateway 503');
              },
            };
          },
        };
      },
    };

    const seenTurns: string[] = [];
    const backupProvider: ChatProvider = {
      async *sendMessage(messages) {
        const last = messages.at(-1);
        const txt = last?.parts.map((p) => ('text' in p ? p.text : '')).join('\n') ?? '';
        seenTurns.push(txt);
        if (seenTurns.length === 1) {
          yield 'Analyzing first turn...\n```openui\nroot = Surface("ops", "Ops Live View"';
          await firstGate;
          yield ')\n```\nFirst turn finished.';
        } else {
          yield `Second turn reply (${messages.length} history msgs).`;
        }
      },
    };

    setChatProvider(primaryFailingProvider);

    const resolvedApprovals: Array<[string, boolean]> = [];
    const view = render(CopilotPanel, {
      props: {
        open: true,
        autoAnalyzeOnOpen: false,
        fallbackProviders: [backupProvider],
        pendingApprovals: [
          {
            id: 'ap-99',
            createdAt: Date.now(),
            operation: {
              kind: 'update',
              resource: 'orders',
              id: 'ORD-88',
              values: { status: 'expedited', priority: 1 },
            } as never,
          },
        ],
        onResolveApproval: (id, ok) => resolvedApprovals.push([id, ok]),
      },
    });

    // Approval card renders structured field-level diff preview
    const diffList = view.getByTestId('copilot-approval-diff-ap-99');
    expect(diffList.textContent).toContain('status');
    expect(diffList.textContent).toContain('expedited');
    await fireEvent.click(view.getByText('Approve'));
    expect(resolvedApprovals).toEqual([['ap-99', true]]);

    // Submit Turn 1 via suggestion chip -> fails over from primaryFailingProvider to backupProvider and shows streaming fence skeleton!
    const suggestionChip = view.container.querySelector<HTMLButtonElement>('[data-copilot-suggestion]');
    expect(suggestionChip).toBeTruthy();
    if (suggestionChip) await fireEvent.click(suggestionChip);

    await waitFor(() => {
      expect(view.getByTestId('streaming-fence-skeleton').getAttribute('data-streaming-fence-skeleton')).toBe('surface');
    });

    // While Turn 1 is STILL streaming, enqueue Turn 2 with a text attachment!
    const attachInput = view.getByTestId('copilot-attach-input') as HTMLInputElement;
    const csvFile = new File(['id,amount\n1,500'], 'cohort.csv', { type: 'text/csv' });
    await fireEvent.change(attachInput, { target: { files: [csvFile] } });
    await waitFor(() => expect(view.getByTestId('copilot-attachments-bar').textContent).toContain('cohort.csv'));

    const input = view.getByRole('textbox', { name: 'Ask Copilot' }) as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Compare against attached cohort' } });
    const form = input.closest('form');
    if (form) await fireEvent.submit(form);

    // Turn 2 appears immediately in 'queued' status with +1 queued badge!
    await waitFor(() => {
      expect(view.getByTestId('copilot-queue-badge').textContent).toContain('+1 queued');
    });

    // Release Turn 1 -> Turn 1 completes and Turn 2 drains automatically with multi-turn history + attachment preview!
    releaseFirstTurn?.();

    await waitFor(() => {
      expect(view.container.textContent).toContain('First turn finished.');
      expect(view.container.textContent).toContain('Second turn reply (3 history msgs).');
    });
    expect(seenTurns[1]).toContain('cohort.csv');
    expect(seenTurns[1]).toContain('id,amount');
  });
});
