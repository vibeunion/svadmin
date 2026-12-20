import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import {
  ChatActionApprovalCard,
  ChatDialog,
  applyChatTriggerSelection,
  detectChatInputTrigger,
  filterMentionEntities,
  filterSlashCommands,
  formatMentionChipToken,
  type AgentProvider,
  type ChatMentionEntityItem,
  type ChatSlashCommandItem,
} from './index.js';
import { setAgentProvider, resetChatProvider } from '@svadmin/core';

describe('Ecosystem V4 — @svadmin/ai-elements Rich Sender, Edit-before-Approve & Telemetry', () => {
  it('detects and applies / slash commands and @ business entity mentions accurately', () => {
    const slashItems: readonly ChatSlashCommandItem[] = [
      { key: 's1', command: 'summarize', label: 'Summarize Region', template: 'Summarize revenue for ' },
      { key: 's2', command: 'audit', label: 'Audit Access Logs' },
    ];
    const mentionItems: readonly ChatMentionEntityItem[] = [
      { id: 'ORD-901', label: 'Order #901', resource: 'orders', subtitle: 'APAC Enterprise' },
      { id: 'TEN-04', label: 'Acme Corp', resource: 'tenants' },
    ];

    const slashTrig = detectChatInputTrigger('/sum');
    expect(slashTrig).toEqual({ kind: 'slash', query: 'sum', startIndex: 0, endIndex: 4 });
    const matchedSlash = filterSlashCommands(slashItems, slashTrig?.query ?? '');
    expect(matchedSlash.map((item) => item.command)).toEqual(['summarize']);
    if (slashTrig && matchedSlash[0]) {
      const applied = applyChatTriggerSelection('/sum', slashTrig, matchedSlash[0].template ?? '/summarize ');
      expect(applied.text).toBe('Summarize revenue for ');
    }

    const textWithAt = 'Inspect @ord';
    const mentionTrig = detectChatInputTrigger(textWithAt);
    expect(mentionTrig).toEqual({ kind: 'mention', query: 'ord', startIndex: 8, endIndex: 12 });
    const matchedMentions = filterMentionEntities(mentionItems, mentionTrig?.query ?? '');
    expect(matchedMentions[0]?.id).toBe('ORD-901');
    if (mentionTrig && matchedMentions[0]) {
      const applied = applyChatTriggerSelection(
        textWithAt,
        mentionTrig,
        formatMentionChipToken(matchedMentions[0]),
      );
      expect(applied.text).toBe('Inspect @[orders:ORD-901|Order #901] ');
    }
  });

  it('supports inline Edit-before-Approve parameter editing on ChatActionApprovalCard', async () => {
    const approvedPayloads: Array<Record<string, unknown> | undefined> = [];
    render(ChatActionApprovalCard, {
      props: {
        approvalId: 'app-1',
        tool: 'bulkArchiveOrders',
        description: 'Archive stale draft orders',
        input: { limit: 500, dryRun: false, region: 'APAC' },
        onApprove: (edited) => approvedPayloads.push(edited),
      },
    });

    await fireEvent.click(screen.getByTestId('approval-toggle-edit'));
    const limitInput = document.querySelector('[data-approval-field="limit"]') as HTMLInputElement;
    expect(limitInput).toBeTruthy();
    await fireEvent.input(limitInput, { target: { value: '50' } });

    const dryRunToggle = document.querySelector('[data-approval-field="dryRun"]') as HTMLInputElement;
    await fireEvent.click(dryRunToggle);

    await fireEvent.click(screen.getByText('Save & Approve'));
    expect(approvedPayloads.length).toBe(1);
    expect(approvedPayloads[0]).toEqual({ limit: 50, dryRun: true, region: 'APAC' });
  });

  it('integrates slash menu, async @ mentions, Edit-before-Approve, and usageTelemetry inside ChatDialog', async () => {
    let capturedEditedArgs: Record<string, unknown> | undefined;
    const mockAgent: AgentProvider = {
      async *chat() {
        yield {
          type: 'approval_request',
          id: 'req-edit-1',
          tool: 'updateQuota',
          args: { tenantId: 'T-1', quota: 1000 },
          description: 'Increase tenant quota',
        };
        yield { type: 'done' };
      },
      async approveToolCall(_id, _approved, options) {
        capturedEditedArgs = options.editedArgs;
      },
    };
    setAgentProvider(mockAgent);

    try {
      render(ChatDialog, {
        props: {
          defaultOpen: true,
          slashCommands: [
            { key: 'quota', command: 'quota', label: 'Adjust Quota', template: 'Update quota for ' },
          ],
          onSearchMentions: async (q) => [
            { id: 'T-1', label: `Tenant ${q.toUpperCase()}`, resource: 'tenants' },
          ],
          usageTelemetry: {
            model: 'gemini-2.5-pro',
            promptTokens: 320,
            completionTokens: 140,
            ttftMs: 185,
            totalMs: 940,
          },
        },
      });

      // 验证遥测条渲染
      const telemetry = screen.getByTestId('chat-usage-telemetry');
      expect(telemetry.textContent).toContain('460 tokens');
      expect(telemetry.textContent).toContain('TTFT 185ms');

      // 验证 `/` 斜杠指令菜单触发与选择
      const textarea = screen.getByRole('textbox', { name: 'Message AI assistant' }) as HTMLTextAreaElement;
      await fireEvent.input(textarea, { target: { value: '/quo' } });
      const menu = await screen.findByTestId('chat-rich-trigger-menu');
      expect(menu.getAttribute('data-trigger-kind')).toBe('slash');
      await fireEvent.click(screen.getByText('Adjust Quota'));
      expect(textarea.value).toBe('Update quota for ');

      // 验证异步 `@` 实体提及搜索与插入
      await fireEvent.input(textarea, { target: { value: 'Update quota for @apac' } });
      const mentionBtn = await screen.findByText('@Tenant APAC');
      await fireEvent.click(mentionBtn);
      expect(textarea.value).toContain('@[tenants:T-1|Tenant APAC]');

      // 提交消息并触发带内联改参的 HITL 审批
      await fireEvent.click(screen.getByText('Send'));
      const editToggle = await screen.findByTestId('approval-toggle-edit');
      await fireEvent.click(editToggle);
      const quotaInput = document.querySelector('[data-approval-field="quota"]') as HTMLInputElement;
      await fireEvent.input(quotaInput, { target: { value: '2500' } });
      await fireEvent.click(screen.getByText('Save & Approve'));

      expect(capturedEditedArgs).toEqual({ tenantId: 'T-1', quota: 2500 });
    } finally {
      resetChatProvider();
    }
  });
});
