import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAINotification,
  type AINotificationConstructorLike,
  type AINotificationInstanceLike,
} from './ai-notification.js';
import Prompts, { type PromptsItem } from './components/Prompts.svelte';
import Sender, { type SenderSlotConfigItem } from './components/Sender.svelte';
import Welcome from './components/Welcome.svelte';
import Horizon17ProviderHost from './horizon17-provider.test-host.svelte';

function mustQuery<E extends Element>(root: ParentNode, selector: string): E {
  const found = root.querySelector<E>(selector);
  if (!found) throw new Error(`Expected element matching ${selector}`);
  return found;
}

interface MockNotifRecord {
  title: string;
  tag?: string;
  closed: boolean;
  instance: AINotificationInstanceLike;
}

const mockCreatedRecords: MockNotifRecord[] = [];

class TopLevelMockNotification implements AINotificationInstanceLike {
  static permission: 'default' | 'denied' | 'granted' = 'default';
  static async requestPermission(): Promise<'default' | 'denied' | 'granted'> {
    TopLevelMockNotification.permission = 'granted';
    return 'granted';
  }
  onclick: ((event: unknown) => void) | null = null;
  onclose: ((event: unknown) => void) | null = null;
  constructor(title: string, options?: { readonly tag?: string }) {
    mockCreatedRecords.push({
      title,
      ...(options?.tag ? { tag: options.tag } : {}),
      closed: false,
      instance: this,
    });
  }
  close(): void {
    const match = mockCreatedRecords.find((c) => c.instance === this);
    if (match) match.closed = true;
  }
}

afterEach(() => {
  cleanup();
  mockCreatedRecords.length = 0;
  TopLevelMockNotification.permission = 'default';
});

describe('Horizon-17 Lane 3: Tailwind-first Sender slotConfig/skill/speech, Welcome, Prompts & createAINotification', () => {
  it('supports structured Sender slotConfig (text/input/select/tag/content), cross-slot keyboard nav, tag removal, and dual-arg onSubmit', async () => {
    const onSubmit = vi.fn();
    const onSlotChange = vi.fn();
    const onSkillRemove = vi.fn();

    const slotConfig: readonly SenderSlotConfigItem[] = [
      { type: 'text', value: '请使用 ' },
      {
        type: 'select',
        key: 'framework',
        label: 'Framework',
        options: [
          { label: 'Svelte 5', value: 'svelte5' },
          { label: 'Tailwind v4', value: 'tailwind4' },
        ],
        defaultValue: 'svelte5',
      },
      { type: 'text', value: ' 分析 ' },
      { type: 'input', key: 'target', label: 'Target', placeholder: '模块名', defaultValue: '订单表' },
      { type: 'text', value: ' 并附带 ' },
      { type: 'tag', key: 'auditTag', label: '性能基线', value: '[性能基线]' },
      { type: 'text', value: ' 说明：' },
      { type: 'content', key: 'detail', placeholder: '补充要求', defaultValue: '输出核心指标' },
    ];

    const view = render(Sender, {
      slotConfig,
      skill: { key: 'sql-copilot', label: 'SQL Copilot' },
      onSkillRemove,
      allowSpeech: true,
      onSubmit,
      onSlotChange,
    });

    expect(view.getByTestId('sender').getAttribute('data-slot-mode')).toBe('true');
    expect(view.queryByTestId('sender-textarea')).toBeNull();
    expect(view.getByTestId('sender-skill-tag').textContent).toContain('SQL Copilot');

    const selectEl = mustQuery<HTMLSelectElement>(view.container, '[data-sender-slot-key="framework"]');
    const inputEl = mustQuery<HTMLInputElement>(view.container, '[data-sender-slot-key="target"]');
    const tagEl = mustQuery<HTMLElement>(view.container, '[data-sender-slot-key="auditTag"]');
    const detailEl = mustQuery<HTMLInputElement>(view.container, '[data-sender-slot-key="detail"]');

    await fireEvent.change(selectEl, { target: { value: 'tailwind4' } });
    await fireEvent.input(inputEl, { target: { value: '结算中心' } });
    expect(onSlotChange).toHaveBeenCalled();

    inputEl.focus();
    inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    await fireEvent.keyDown(inputEl, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tagEl);

    await fireEvent.focus(detailEl);
    view.component.injectSpeechTranscript('含分位数耗时');
    expect(view.getByTestId('sender-speech-button').getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(view.getByTestId('sender-speech-button'));
    expect(view.getByTestId('sender-speech-button').getAttribute('aria-pressed')).toBe('true');

    await fireEvent.click(view.getByTestId('sender-submit'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [submittedPrompt, submittedSlots] = onSubmit.mock.calls[0] as [string, Record<string, string>];
    expect(submittedPrompt).toContain('tailwind4');
    expect(submittedPrompt).toContain('结算中心');
    expect(submittedPrompt).toContain('[性能基线]');
    expect(submittedPrompt).toContain('输出核心指标 含分位数耗时');
    expect(submittedSlots['framework']).toBe('tailwind4');
    expect(submittedSlots['target']).toBe('结算中心');
    expect(submittedSlots['detail']).toBe('输出核心指标 含分位数耗时');

    const removeTagBtn = mustQuery<HTMLButtonElement>(view.container, '[data-sender-slot-tag-remove="auditTag"]');
    await fireEvent.click(removeTagBtn);
    expect(view.container.querySelector('[data-sender-slot-key="auditTag"]')).toBeNull();

    await fireEvent.click(view.getByTestId('sender-skill-remove'));
    expect(onSkillRemove).toHaveBeenCalledWith('sql-copilot');

    view.component.clear();
    expect(view.component.getSlotValues()['target']).toBe('');
    expect(view.component.getSlotValues()['detail']).toBe('');
  });

  it('preserves single-argument onSubmit(trimmed) in standard textarea mode', async () => {
    const onSubmit = vi.fn();
    const view = render(Sender, {
      value: '  生成季度营收看板  ',
      onSubmit,
    });

    await fireEvent.click(view.getByTestId('sender-submit'));
    expect(onSubmit).toHaveBeenCalledWith('生成季度营收看板');
    expect(onSubmit.mock.calls[0]?.length).toBe(1);
  });

  it('renders Welcome filled/borderless variants, Prompts wrap/vertical/nested groups, and inherits AIProvider context', async () => {
    const onPromptSelect = vi.fn();
    const items: readonly PromptsItem[] = [
      {
        key: 'group-ops',
        label: '运维诊断',
        icon: '⚡',
        badge: '热门',
        description: '快速排查集群与慢查询',
        children: [
          { key: 'slow-sql', label: '分析最近 1 小时慢 SQL', description: '按 P99 排序' },
          { key: 'disabled-item', label: '高危回滚', disabled: true },
        ],
      },
      {
        key: 'direct-report',
        label: '生成周报摘要',
        description: '汇总核心业务指标变化',
      },
    ];

    const view = render(Horizon17ProviderHost, {
      locale: 'zh-CN',
      dir: 'rtl',
      classPrefix: 'teamx',
      items,
      onPromptSelect,
    });

    const welcome = view.getByTestId('ai-welcome');
    expect(welcome.getAttribute('dir')).toBe('rtl');
    expect(welcome.getAttribute('data-locale')).toBe('zh');
    expect(welcome.getAttribute('data-variant')).toBe('filled');
    expect(welcome.className).toContain('teamx-ai-welcome');
    expect(welcome.className).toContain('provider-welcome-root');
    expect(view.getByTestId('welcome-extra-badge').textContent).toBe('v2');

    const prompts = view.getByTestId('ai-prompts');
    expect(prompts.getAttribute('dir')).toBe('rtl');
    expect(prompts.getAttribute('data-wrap')).toBe('true');
    expect(prompts.className).toContain('teamx-ai-prompts');
    expect(prompts.className).toContain('provider-prompts-root');

    const childBtn = mustQuery<HTMLButtonElement>(view.container, '[data-prompt-key="slow-sql"]');
    await fireEvent.click(childBtn);
    expect(onPromptSelect).toHaveBeenCalledTimes(1);
    expect(onPromptSelect.mock.calls[0]?.[0]?.key).toBe('slow-sql');

    const disabledBtn = mustQuery<HTMLButtonElement>(view.container, '[data-prompt-key="disabled-item"]');
    expect(disabledBtn.disabled).toBe(true);
    await fireEvent.click(disabledBtn);
    expect(onPromptSelect).toHaveBeenCalledTimes(1);

    cleanup();
    const borderless = render(Welcome, { variant: 'borderless', title: 'Minimal Hero' });
    expect(borderless.getByTestId('ai-welcome').getAttribute('data-variant')).toBe('borderless');

    const verticalPrompts = render(Prompts, {
      items: [{ key: 'p1', label: 'One' }],
      vertical: true,
      wrap: false,
    });
    expect(verticalPrompts.getByTestId('ai-prompts').getAttribute('data-vertical')).toBe('true');
  });

  it('manages Web Notification lifecycle via createAINotification with tag deduplication, hidden-tab gating, and auto-close', async () => {
    vi.useFakeTimers();
    try {
      let docHidden = false;
      const focusWindow = vi.fn();
      const controller = createAINotification({
        NotificationClass: TopLevelMockNotification as unknown as AINotificationConstructorLike,
        isDocumentHidden: () => docHidden,
        focusWindow,
      });

      expect(controller.permission).toBe('default');
      expect(controller.open({ title: 'Blocked' })).toBeNull();

      expect(await controller.requestPermission()).toBe('granted');
      expect(controller.permission).toBe('granted');

      expect(controller.open({ title: 'Foreground', requireHiddenDocument: true })).toBeNull();
      docHidden = true;

      const first = controller.open({
        title: 'Task #1 complete',
        tag: 'thread-42',
        requireHiddenDocument: true,
      });
      expect(first?.key).toBe('thread-42');
      expect(mockCreatedRecords).toHaveLength(1);
      expect(mockCreatedRecords[0]?.closed).toBe(false);

      const onClick = vi.fn();
      controller.open({
        title: 'Task #2 complete',
        tag: 'thread-42',
        durationMs: 1500,
        onClick,
      });
      expect(mockCreatedRecords).toHaveLength(2);
      expect(mockCreatedRecords[0]?.closed).toBe(true);
      expect(mockCreatedRecords[1]?.closed).toBe(false);

      mockCreatedRecords[1]?.instance.onclick?.({ type: 'click' });
      expect(focusWindow).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(mockCreatedRecords[1]?.closed).toBe(true);

      controller.open({ title: 'Auto close', tag: 'auto-1', durationMs: 500 });
      controller.open({ title: 'Persistent', tag: 'persist-1' });
      expect(mockCreatedRecords[2]?.closed).toBe(false);
      vi.advanceTimersByTime(600);
      expect(mockCreatedRecords[2]?.closed).toBe(true);
      expect(mockCreatedRecords[3]?.closed).toBe(false);

      controller.closeAll();
      expect(mockCreatedRecords[3]?.closed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
