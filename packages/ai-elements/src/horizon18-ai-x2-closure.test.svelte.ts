import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildAIFileTreeFromPaths, type AIFileTreeNode } from './components/AIFileTree.svelte';
import type { BubbleListItem } from './components/BubbleList.svelte';
import type { SuggestionEntry } from './components/Suggestion.svelte';
import Horizon18AIHost from './horizon18-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-18 Lane 3: Pure-Tailwind BubbleList, Cascading Suggestion, FeedbackActions & AIFileTree', () => {
  it('enforces zero <style> blocks across BubbleList, Suggestion, FeedbackActions, and AIFileTree', () => {
    for (const rel of [
      './components/BubbleList.svelte',
      './components/Suggestion.svelte',
      './components/FeedbackActions.svelte',
      './components/AIFileTree.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders declarative BubbleList user/assistant/system/divider items with role defaults, loading indicator, and AIProvider slot inheritance (h18-9)', () => {
    const items: readonly BubbleListItem[] = [
      { key: 'd1', role: 'divider', content: '2026-12-23', dividerKind: 'date', badge: 'New' },
      { key: 's1', role: 'system', content: 'Context attached: 3 schema tables', systemTone: 'info' },
      { key: 'u1', role: 'user', content: '分析本季度区域履约时效' },
      { key: 'a1', role: 'assistant', content: '', loading: true },
    ];

    const view = render(Horizon18AIHost, {
      items,
      roles: {
        user: { variant: 'filled', shape: 'round', avatarText: 'ME' },
        assistant: { variant: 'outlined', avatarText: 'AI', headerText: 'Ops Copilot' },
      },
      suggestions: [],
      filePaths: ['src/index.ts'],
    });

    const listRoot = view.getByTestId('ai-bubble-list');
    expect(listRoot.className).toContain('provider-bubble-list');
    expect(view.container.querySelector('[data-bubble-key="d1"]')?.getAttribute('data-bubble-role')).toBe('divider');
    expect(view.container.querySelector('[data-bubble-key="s1"]')?.getAttribute('data-bubble-role')).toBe('system');
    expect(view.getByTestId('ai-bubble-list-loading')).toBeTruthy();
    expect(view.getAllByTestId('ai-bubble-list-avatar')).toHaveLength(2);
  });

  it('drives Suggestion slash & @ triggers, cascading children drill-down, keyboard ArrowRight/ArrowLeft/Enter, and Escape dismissal (h18-9)', async () => {
    const onSuggestionSelect = vi.fn();
    const suggestions: readonly SuggestionEntry[] = [
      {
        value: 'sql',
        label: 'SQL 诊断',
        description: '数据库慢查询与索引分析',
        triggerChar: '/',
        children: [
          { value: 'sql:slow', label: '最近 1 小时慢查询', badge: 'P99' },
          { value: 'sql:lock', label: '锁等待拓扑' },
        ],
      },
      {
        value: 'table:orders',
        label: 'orders 订单主表',
        triggerChar: '@',
      },
    ];

    const view = render(Horizon18AIHost, {
      items: [],
      suggestions,
      filePaths: [],
      onSuggestionSelect,
    });

    expect(view.queryByTestId('ai-suggestion-popup')).toBeNull();

    expect(view.component.feedInput('/sq')).toBe(true);
    await tick();
    expect(view.getByTestId('ai-suggestion-popup')).toBeTruthy();
    expect(view.getByTestId('ai-suggestion-item-sql')).toBeTruthy();

    view.component.feedKey(new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }));
    await tick();
    expect(view.getByTestId('ai-suggestion-back').textContent).toContain('SQL 诊断');
    expect(view.getByTestId('ai-suggestion-item-sql:slow')).toBeTruthy();

    view.component.feedKey(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
    await tick();
    view.component.feedKey(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await tick();

    expect(onSuggestionSelect).toHaveBeenCalledTimes(1);
    expect(onSuggestionSelect.mock.calls[0]?.[0]).toBe('sql:lock');
    expect((onSuggestionSelect.mock.calls[0]?.[2] as SuggestionEntry[]).map((x) => x.value)).toEqual([
      'sql',
      'sql:lock',
    ]);
    expect(view.queryByTestId('ai-suggestion-popup')).toBeNull();

    expect(view.component.feedInput('请关联 @ord')).toBe(true);
    await tick();
    expect(view.getByTestId('ai-suggestion-item-table:orders')).toBeTruthy();
    view.component.feedKey(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    await tick();
    expect(view.queryByTestId('ai-suggestion-popup')).toBeNull();
  });

  it('dispatches FeedbackActions copy, mutually-exclusive thumbs up/down rating, retry, and AIProvider telemetry hooks (h18-10)', async () => {
    const onCopyTelemetry = vi.fn();
    const onFeedbackTelemetry = vi.fn();
    const onRatingChange = vi.fn();
    const onRetry = vi.fn();

    const view = render(Horizon18AIHost, {
      items: [],
      suggestions: [],
      filePaths: [],
      telemetry: {
        onCopy: onCopyTelemetry,
        onFeedback: onFeedbackTelemetry,
      },
      onRatingChange,
      onRetry,
    });

    const toolbar = view.getByTestId('ai-feedback-actions');
    expect(toolbar.className).toContain('provider-feedback');

    const copyBtn = view.getByTestId('ai-feedback-copy');
    await fireEvent.click(copyBtn);
    expect(copyBtn.getAttribute('data-copied')).toBe('true');
    expect(onCopyTelemetry).toHaveBeenCalledWith({
      component: 'FeedbackActions',
      text: 'SELECT count(*) FROM orders;',
    });

    const upBtn = view.getByTestId('ai-feedback-up');
    const downBtn = view.getByTestId('ai-feedback-down');
    await fireEvent.click(upBtn);
    expect(upBtn.getAttribute('aria-pressed')).toBe('true');
    expect(onRatingChange).toHaveBeenLastCalledWith('up');
    expect(onFeedbackTelemetry).toHaveBeenLastCalledWith({
      component: 'FeedbackActions',
      value: 'up',
      targetId: 'turn-88',
    });

    await fireEvent.click(downBtn);
    expect(upBtn.getAttribute('aria-pressed')).toBe('false');
    expect(downBtn.getAttribute('aria-pressed')).toBe('true');
    expect(onRatingChange).toHaveBeenLastCalledWith('down');

    await fireEvent.click(downBtn);
    expect(downBtn.getAttribute('aria-pressed')).toBe('false');
    expect(onRatingChange).toHaveBeenLastCalledWith(null);

    await fireEvent.click(view.getByTestId('ai-feedback-retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('compiles flat POSIX paths via buildAIFileTreeFromPaths and navigates/collapses AIFileTree with diff badges (h18-10)', async () => {
    const built = buildAIFileTreeFromPaths([
      'packages/surface/src/openui.ts',
      'packages/ui/src/Tag.svelte',
      'README.md',
    ]);
    expect(built[0]?.kind).toBe('folder');
    expect(built[0]?.name).toBe('packages');
    expect(built[1]?.kind).toBe('file');
    expect(built[1]?.name).toBe('README.md');

    const onFileSelect = vi.fn();
    const nodes: readonly AIFileTreeNode[] = [
      {
        path: 'src',
        name: 'src',
        kind: 'folder',
        children: [
          {
            path: 'src/ExecutiveWidget.svelte',
            status: 'added',
            additions: 142,
          },
          {
            path: 'src/legacy.css',
            status: 'deleted',
            deletions: 88,
          },
        ],
      },
    ];

    const view = render(Horizon18AIHost, {
      items: [],
      suggestions: [],
      fileNodes: nodes,
      onFileSelect,
    });

    const treeRoot = view.getByTestId('ai-file-tree');
    expect(treeRoot.className).toContain('provider-file-tree');
    expect(treeRoot.textContent).toContain('+142');
    expect(treeRoot.textContent).toContain('-88');

    const fileBtn = view.getByTestId('ai-file-tree-node-src/ExecutiveWidget.svelte');
    await fireEvent.click(fileBtn);
    expect(onFileSelect).toHaveBeenCalledTimes(1);
    expect(onFileSelect.mock.calls[0]?.[0]).toBe('src/ExecutiveWidget.svelte');
    expect(fileBtn.getAttribute('aria-selected')).toBe('true');

    const folderBtn = view.getByTestId('ai-file-tree-node-src');
    await fireEvent.click(folderBtn);
    expect(view.queryByTestId('ai-file-tree-node-src/ExecutiveWidget.svelte')).toBeNull();

    await fireEvent.click(folderBtn);
    expect(view.getByTestId('ai-file-tree-node-src/ExecutiveWidget.svelte')).toBeTruthy();
  });
});
