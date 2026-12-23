import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatCompactTokenCount } from './components/ContextBudgetBar.svelte';
import Horizon22AIHost from './horizon22-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-22 Lane 3: Copilot Custom CSS Cleanup & Pure-Tailwind ContextBudgetBar', () => {
  it('enforces zero <style> blocks across all 6 cleaned Copilot components and ContextBudgetBar', () => {
    for (const rel of [
      './components/CopilotPanelArtifactDock.svelte',
      './components/CopilotSuggestionMenu.svelte',
      './components/CopilotPromptPlaybook.svelte',
      './components/CopilotTurnItem.svelte',
      './components/CopilotInlineSlotComposer.svelte',
      './components/CopilotReferenceDrawer.svelte',
      './components/ContextBudgetBar.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders pure-Tailwind CopilotSuggestionMenu, CopilotPromptPlaybook, CopilotInlineSlotComposer, and CopilotReferenceDrawer (h22-9)', async () => {
    const onSelectSuggestion = vi.fn();
    const onSelectPrompt = vi.fn();

    const view = render(Horizon22AIHost, {
      onSelectSuggestion,
      onSelectPrompt,
    });

    const opt = view.getByTestId('copilot-suggestion-option-cmd-plan');
    await fireEvent.mouseDown(opt);
    expect(onSelectSuggestion).toHaveBeenCalledWith(expect.objectContaining({ id: 'cmd-plan' }));

    const sqlTab = view.container.querySelector<HTMLButtonElement>('[data-playbook-group="sql"]');
    if (!sqlTab) throw new Error('Expected sql playbook tab');
    await fireEvent.click(sqlTab);
    const idxCard = view.container.querySelector<HTMLButtonElement>('[data-playbook-item="p-idx"]');
    if (!idxCard) throw new Error('Expected p-idx playbook item');
    await fireEvent.click(idxCard);
    expect(onSelectPrompt).toHaveBeenCalledWith(expect.objectContaining({ key: 'p-idx' }));

    const composer = view.getByTestId('copilot-structured-slot-composer');
    expect(composer.textContent).toContain('集群');

    const refDrawer = view.getByTestId('copilot-reference-drawer');
    expect(refDrawer.textContent).toContain('orders#ord-1024');
    await fireEvent.click(view.getByTestId('copilot-reference-toggle'));
    expect(view.queryByTestId('copilot-reference-body')).toBeNull();
  });

  it('drives ContextBudgetBar token ratio, warning/critical status pills, segment breakdown toggle, and onCompact telemetry (h22-10)', async () => {
    expect(formatCompactTokenCount(850)).toBe('850');
    expect(formatCompactTokenCount(4200)).toBe('4.2k');
    expect(formatCompactTokenCount(128_000)).toBe('128k');

    const onCompact = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon22AIHost, {
      onCompact,
      telemetry: { onFeedback },
    });

    const bar = view.getByTestId('ai-context-budget-bar');
    expect(bar.className).toContain('provider-context-budget-bar');
    expect(bar.getAttribute('data-status')).toBe('warning');
    expect(view.getByTestId('ai-context-budget-usage').textContent).toContain('102k / 128k (80%)');
    expect(view.getByTestId('ai-context-budget-status').textContent).toContain('接近上限');

    await fireEvent.click(view.getByTestId('ai-context-budget-toggle'));
    expect(view.getByTestId('ai-context-budget-breakdown').textContent).toContain('知识引用');
    expect(view.getByTestId('ai-context-budget-breakdown').textContent).toContain('34k');

    await fireEvent.click(view.getByTestId('ai-context-budget-compact'));
    expect(onCompact).toHaveBeenCalledTimes(1);
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'ContextBudgetBar',
      value: 'compact',
    });
  });
});
