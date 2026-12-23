import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatToolCallPayload } from './components/ToolCallCard.svelte';
import Horizon21AIHost from './horizon21-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-21 Lane 3: Pure-Tailwind 0-<style> AI Primitives & Standalone ToolCallCard', () => {
  it('enforces zero <style> blocks across all 6 refactored AI components and ToolCallCard', () => {
    for (const rel of [
      './components/AttachmentsDropZone.svelte',
      './components/PromptSlotBar.svelte',
      './components/ChatDialogThreadBar.svelte',
      './components/ModelComparisonCard.svelte',
      './components/ThoughtToolResultCard.svelte',
      './components/CopilotSkillBar.svelte',
      './components/ToolCallCard.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders pure-Tailwind AttachmentsDropZone, PromptSlotBar, CopilotSkillBar, ThoughtToolResultCard, and ModelComparisonCard (h21-9)', async () => {
    const onSlotChange = vi.fn();
    const onSelectSkill = vi.fn();
    const onToggleSwitch = vi.fn();
    const onSelectModel = vi.fn();

    const view = render(Horizon21AIHost, {
      onSlotChange,
      onSelectSkill,
      onToggleSwitch,
      onSelectModel,
    });

    const dropZone = view.getByTestId('attachments-drop-zone');
    await fireEvent.dragEnter(dropZone);
    expect(view.getByTestId('attachments-drop-mask').textContent).toContain('拖拽文件到此处上传');
    await fireEvent.dragLeave(dropZone);
    expect(view.queryByTestId('attachments-drop-mask')).toBeNull();

    const slotBar = view.getByTestId('prompt-slot-bar');
    const numberInput = slotBar.querySelector<HTMLInputElement>('input[type="number"]');
    if (!numberInput) throw new Error('Expected PromptSlotBar number input');
    await fireEvent.input(numberInput, { target: { value: '500' } });
    expect(onSlotChange).toHaveBeenCalledWith(expect.objectContaining({ limit: '500' }));

    await fireEvent.click(view.getByTestId('copilot-skill-pill-rca'));
    expect(onSelectSkill).toHaveBeenCalledWith('rca');

    await fireEvent.click(view.getByTestId('copilot-switch-pill-deep-think'));
    expect(onToggleSwitch).toHaveBeenCalledWith('deep-think', false);

    const metricsCard = view.getByTestId('thought-structured-metrics-t-metrics');
    expect(metricsCard.textContent).toContain('142');
    expect(metricsCard.textContent).toContain('98.4%');

    const winnerCard = view.container.querySelector<HTMLElement>('[data-model-id="m-pro"]');
    if (!winnerCard) throw new Error('Expected winner model card');
    expect(winnerCard.textContent).toContain('Selected');
    const selectButtons = view.getAllByRole('button', { name: 'Use this response' });
    const firstBtn = selectButtons[0];
    if (!firstBtn) throw new Error('Expected model select button');
    await fireEvent.click(firstBtn);
    expect(onSelectModel).toHaveBeenCalledWith(expect.objectContaining({ id: 'm-fast' }));
  });

  it('drives standalone ToolCallCard server namespace badge, payload formatting, copy & rerun telemetry, error alert, and collapse toggle (h21-10)', async () => {
    expect(formatToolCallPayload({ ok: true })).toContain('"ok": true');

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const onRerun = vi.fn();
    const onCopy = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon21AIHost, {
      toolStatus: 'success',
      onRerun,
      telemetry: { onCopy, onFeedback },
    });

    const card = view.getByTestId('ai-tool-call-card');
    expect(card.className).toContain('provider-tool-call-card');
    expect(view.getByTestId('ai-tool-call-server').textContent).toBe('postgres-mcp');
    expect(view.getByTestId('ai-tool-call-name').textContent).toBe('inspect_replica_lag');
    expect(view.getByTestId('ai-tool-call-status').textContent).toContain('已完成');
    expect(view.getByTestId('ai-tool-call-duration').textContent).toBe('184ms');
    expect(view.getByTestId('ai-tool-call-args').textContent).toContain('ap-southeast-1');
    expect(view.getByTestId('ai-tool-call-result').textContent).toContain('"lagMs": 48');

    await fireEvent.click(view.getByTestId('ai-tool-call-copy'));
    expect(onCopy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'ToolCallCard' }),
    );

    await fireEvent.click(view.getByTestId('ai-tool-call-rerun'));
    expect(onRerun).toHaveBeenCalledWith('call-pg-inspect-01');
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'ToolCallCard',
      value: 'rerun',
      targetId: 'call-pg-inspect-01',
    });

    await fireEvent.click(view.getByTestId('ai-tool-call-toggle'));
    expect(card.getAttribute('data-expanded')).toBe('false');
    expect(view.queryByTestId('ai-tool-call-body')).toBeNull();
    cleanup();

    const errView = render(Horizon21AIHost, {
      toolStatus: 'error',
      errorText: 'Connection pool exhausted on ro-02',
      onRerun,
    });
    expect(errView.getByTestId('ai-tool-call-status').textContent).toContain('失败');
    expect(errView.getByTestId('ai-tool-call-error').textContent).toContain(
      'Connection pool exhausted on ro-02',
    );
  });
});
