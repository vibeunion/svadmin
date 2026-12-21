import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { resetChatProvider, setChatProvider, type ChatProvider } from '@svadmin/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopilotPanel from './components/CopilotPanel.svelte';
import Response from './components/Response.svelte';

afterEach(() => {
  cleanup();
  resetChatProvider();
});

describe('Horizon-3 P0 & P1.1 — Live Statement-by-Statement OpenUI Streaming & Unified CopilotPanel', () => {
  it('mounts OpenUI widgets statement-by-statement mid-stream while preserving completed node DOM identity and guarding unready charts', async () => {
    const chunk1 = [
      'Live telemetry:',
      '```openui',
      'root = Surface("ops_live", "Realtime Operations", [s1], [m1, c1, t1])',
      '$region = Param("enum", "APAC", "Region", ["APAC", "EMEA"])',
      'm1 = Metric("kpi_1", "Total Throughput", "compact", null, 6)',
      'c1 = LineChart("chart_1", "Latency Series", 6)',
    ].join('\n');

    const view = render(Response, {
      props: {
        streaming: true,
        text: chunk1,
      },
    });

    const canvas = view.getByTestId('live-openui-stream-canvas');
    expect(canvas.getAttribute('data-openui-surface-id')).toBe('ops_live');
    expect(canvas.textContent).toContain('Realtime Operations');

    const m1NodeBefore = view.getByTestId('live-openui-node-m1');
    expect(m1NodeBefore.textContent).toContain('Total Throughput');

    // c1 is a chart whose source s1 has not streamed yet -> guarded from empty-series crash!
    const c1NodeBefore = view.getByTestId('live-openui-node-c1');
    expect(c1NodeBefore.getAttribute('data-openui-chart-ready')).toBe('false');
    expect(view.getByTestId('live-openui-chart-guard').textContent).toContain('Awaiting series data');

    // t1 is forward-referenced in root -> rendered as a pending slot placeholder
    expect(view.getByTestId('live-openui-pending-t1')).toBeTruthy();

    // Stream chunk 2: s1 and t1 arrive -> m1 keeps stable DOM node reference, c1 flips chartDataReady=true, t1 mounts!
    const chunk2 = `${chunk1}\ns1 = Source({"id":"s1","type":"resource-list","resource":"orders"})\nc1 = LineChart("chart_1", "Latency Series", "s1:/items", 6)\nt1 = ResourceTable("tbl_1", "Live Orders", ["id", "amount"], "s1:/items", 12)`;

    await view.rerender({
      streaming: true,
      text: chunk2,
    });

    const m1NodeAfter = view.getByTestId('live-openui-node-m1');
    expect(m1NodeAfter).toBe(m1NodeBefore);
    expect(view.getByTestId('live-openui-node-c1').getAttribute('data-openui-chart-ready')).toBe('true');
    expect(view.getByTestId('live-openui-node-t1').textContent).toContain('Live Orders');
    expect(view.queryByTestId('live-openui-pending-t1')).toBeNull();
  });

  it('supports inline [slot=value] composer tokens, user-bubble editing with MessageBranch switching, and feedback/audio actions in CopilotPanel', async () => {
    const promptsReceived: string[] = [];
    const mockProvider: ChatProvider = {
      async *sendMessage(messages) {
        const leaf = messages.at(-1);
        const promptText = leaf?.parts.map((p) => ('text' in p ? p.text : '')).join(' ') ?? '';
        promptsReceived.push(promptText);
        yield `Answer #${promptsReceived.length} for: ${promptText}`;
      },
    };
    setChatProvider(mockProvider);

    const feedbackLog: Array<{ turnId: string; rating: string }> = [];
    const view = render(CopilotPanel, {
      props: {
        open: true,
        autoAnalyzeOnOpen: false,
        enablePromptSlots: false,
        onFeedback: (turnId, rating) => feedbackLog.push({ turnId, rating }),
      },
    });

    // 1. Type an inline [region=EMEA] token -> inline fill chip appears and expands on submit!
    const input = view.getByRole('textbox', { name: 'Ask Copilot' }) as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Audit [region=EMEA] orders' } });

    const chipContainer = await waitFor(() => view.getByTestId('copilot-inline-slot-chips'));
    const inlineFillInput = chipContainer.querySelector('input') as HTMLInputElement;
    expect(inlineFillInput.value).toBe('EMEA');

    // Update inline chip value to APAC
    await fireEvent.input(inlineFillInput, { target: { value: 'APAC' } });
    expect(input.value).toContain('[region=APAC]');

    const form = input.closest('form');
    if (form) await fireEvent.submit(form);

    await waitFor(() => {
      expect(view.container.textContent).toContain('Answer #1 for: Audit APAC orders');
    });

    // 2. Click Helpful feedback button on Bubble footer Actions
    const likeBtn = view.getByTestId('copilot-feedback-like');
    await fireEvent.click(likeBtn);
    expect(feedbackLog).toEqual([{ turnId: 'turn-1', rating: 'like' }]);
    expect(likeBtn.getAttribute('aria-pressed')).toBe('true');

    // 3. Edit user bubble and confirm -> creates Branch 2 and renders MessageBranch switcher (2 / 2)!
    const editBtn = view.getByTestId('copilot-edit-turn');
    await fireEvent.click(editBtn);

    const editInput = view.getByLabelText('Edit message prompt') as HTMLInputElement;
    await fireEvent.input(editInput, { target: { value: 'Audit AMER high-value orders' } });
    await fireEvent.click(view.getByLabelText('Confirm edit'));

    await waitFor(() => {
      expect(view.container.textContent).toContain('Answer #2 for: Audit AMER high-value orders');
    });

    const branchSwitcher = view.getByTestId('copilot-branch-switcher');
    expect(branchSwitcher.textContent).toContain('2 / 2');

    // Switch back to Branch 1 via MessageBranch previous button
    const prevBranchBtn = view.getByLabelText('Previous message branch');
    await fireEvent.click(prevBranchBtn);
    await waitFor(() => {
      expect(branchSwitcher.textContent).toContain('1 / 2');
      expect(view.container.textContent).toContain('Answer #1 for: Audit APAC orders');
    });
    void vi;
  });
});
