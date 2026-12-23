import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeSubagentGroupSummary } from './components/SubagentTaskCard.svelte';
import Horizon23AIHost from './horizon23-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-23 Lane 3: Top-Level AI Workbench Custom CSS Cleanup & Pure-Tailwind SubagentTaskCard', () => {
  it('enforces zero <style> blocks and zero hardcoded color literals across ArtifactWorkspace, CopilotConversationsDrawer, ThoughtChain, and SubagentTaskCard', () => {
    for (const rel of [
      './components/ArtifactWorkspace.svelte',
      './components/CopilotConversationsDrawer.svelte',
      './components/ThoughtChain.svelte',
      './components/SubagentTaskCard.svelte',
    ]) {
      const src = readFile(rel);
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('renders pure-Tailwind ArtifactWorkspace semantic diff badges, CopilotConversationsDrawer flat search/pin, and ThoughtChain retry (h23-9)', async () => {
    const onSelectSession = vi.fn();
    const onRetryThought = vi.fn();

    const view = render(Horizon23AIHost, {
      onSelectSession,
      onRetryThought,
    });

    const sessionBtn = view.getByTestId('copilot-session-item-sess-2');
    await fireEvent.click(sessionBtn);
    expect(onSelectSession).toHaveBeenCalledWith('sess-2');

    const retryThoughtBtn = view.container.querySelector<HTMLButtonElement>('[data-thought-retry="step-2"]');
    if (!retryThoughtBtn) throw new Error('Expected ThoughtChain retry button');
    await fireEvent.click(retryThoughtBtn);
    expect(onRetryThought).toHaveBeenCalledWith(expect.objectContaining({ key: 'step-2' }));

    await fireEvent.click(view.getByTestId('artifact-tab-diff'));
    const addedBadge = view.getByTestId('artifact-diff-added');
    const removedBadge = view.getByTestId('artifact-diff-removed');
    expect(addedBadge.textContent).toBe('+1');
    expect(removedBadge.textContent).toBe('-1');
    expect(addedBadge.className).toContain('text-success');
    expect(removedBadge.className).toContain('text-destructive');
  });

  it('drives SubagentTaskCard parallel delegation summary, progressbar, inspect/retry callbacks, and AIProvider telemetry (h23-10)', async () => {
    const summary = computeSubagentGroupSummary([
      { id: 'a1', role: 'DB', task: 'Check lag', status: 'completed' },
      { id: 'a2', role: 'Auth', task: 'Check policy', status: 'completed' },
      { id: 'a3', role: 'Edge', task: 'Check CDN', status: 'blocked' },
      { id: 'a4', role: 'Queue', task: 'Check backlog', status: 'queued' },
    ]);
    expect(summary).toEqual({
      total: 4,
      completed: 2,
      running: 0,
      queued: 1,
      blocked: 1,
      failed: 0,
      percent: 50,
      overallStatus: 'blocked',
    });

    const onInspectAgent = vi.fn();
    const onRetryAgent = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon23AIHost, {
      onInspectAgent,
      onRetryAgent,
      telemetry: { onFeedback },
    });

    const card = view.getByTestId('ai-subagent-task-card');
    expect(card.className).toContain('provider-subagent-task-card');
    expect(card.getAttribute('data-status')).toBe('failed');
    expect(view.getByTestId('ai-subagent-fraction').textContent).toContain('1 / 3');
    expect(view.getByTestId('ai-subagent-overall-status').textContent).toContain('执行失败');

    await fireEvent.click(view.getByTestId('ai-subagent-retry-ag-sec'));
    expect(onRetryAgent).toHaveBeenCalledWith(expect.objectContaining({ id: 'ag-sec' }));
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'SubagentTaskCard',
      value: 'retry',
      targetId: 'ag-sec',
    });

    await fireEvent.click(view.getByTestId('ai-subagent-inspect-ag-db'));
    expect(onInspectAgent).toHaveBeenCalledWith(expect.objectContaining({ id: 'ag-db' }));
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'SubagentTaskCard',
      value: 'inspect',
      targetId: 'ag-db',
    });

    await fireEvent.click(view.getByTestId('ai-subagent-toggle'));
    expect(view.queryByTestId('ai-subagent-list')).toBeNull();
  });
});
