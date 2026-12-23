import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AttachmentEntry } from './components/Attachments.svelte';
import Horizon19AIHost from './horizon19-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Horizon-19 Lane 3: Pure-Tailwind 0-<style> Bubble Typing, Attachments & ConfirmationCard', () => {
  it('enforces zero <style> blocks across Bubble, BubbleSystem, BubbleDivider, SenderSwitch, Attachments, and ConfirmationCard', () => {
    for (const rel of [
      './components/Bubble.svelte',
      './components/BubbleSystem.svelte',
      './components/BubbleDivider.svelte',
      './components/SenderSwitch.svelte',
      './components/Attachments.svelte',
      './components/ConfirmationCard.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('streams Bubble text progressively by Unicode code points with typing cursor, placement="end", and pure-Tailwind SenderSwitch/System/Divider (h19-9)', async () => {
    vi.useFakeTimers();
    const onTypingComplete = vi.fn();
    const onSwitchChange = vi.fn();

    const view = render(Horizon19AIHost, {
      bubbleText: '🚀OK!完成',
      bubblePlacement: 'end',
      typing: { step: 2, interval: 20, suffix: '▍' },
      onTypingComplete,
      onSwitchChange,
    });

    const bubbleRoot = view.container.querySelector<HTMLElement>('[data-slot="bubble-root"]');
    if (!bubbleRoot) throw new Error('Expected bubble root');
    expect(bubbleRoot.getAttribute('data-placement')).toBe('end');
    expect(bubbleRoot.getAttribute('data-typing')).toBe('true');
    expect(bubbleRoot.className).toContain('ms-auto');
    expect(bubbleRoot.className).toContain('rounded-se-[2px]');

    const renderedText = view.getByTestId('bubble-rendered-text');
    expect(view.getByTestId('bubble-typing-cursor').textContent).toBe('▍');

    await vi.advanceTimersByTimeAsync(25);
    expect(renderedText.textContent).toContain('🚀O');

    await vi.advanceTimersByTimeAsync(100);
    expect(onTypingComplete).toHaveBeenCalledTimes(1);
    expect(bubbleRoot.getAttribute('data-typing')).toBe('false');
    expect(renderedText.textContent).toBe('🚀OK!完成');

    const switchBtn = view.getByRole('switch');
    expect(switchBtn.textContent).toContain('快速响应');
    await fireEvent.click(switchBtn);
    expect(onSwitchChange).toHaveBeenCalledWith(true);
  });

  it('renders pure-Tailwind Attachments empty dropzone, scrollX/wrap strips, upload progressbars, removal, and bounded file intake (h19-10)', async () => {
    const emptyView = render(Horizon19AIHost, {
      attachments: [],
    });
    expect(emptyView.getByTestId('ai-attachments').className).toContain('provider-attachments');
    expect(emptyView.getByTestId('ai-attachments-empty').textContent).toContain('点击上传诊断日志');
    cleanup();

    const onRemoveAttachment = vi.fn();
    const onAddFiles = vi.fn();
    const items: readonly AttachmentEntry[] = [
      { uid: 'f1', name: 'slow-query.sql', size: 2048, status: 'done' },
      { uid: 'f2', name: 'trace-dump.json', status: 'uploading', percent: 65 },
      { uid: 'f3', name: 'corrupt.csv', status: 'error', errorText: '解析失败' },
    ];

    const view = render(Horizon19AIHost, {
      attachments: items,
      overflow: 'wrap',
      maxCount: 4,
      onRemoveAttachment,
      onAddFiles,
    });

    const root = view.getByTestId('ai-attachments');
    expect(root.getAttribute('data-overflow')).toBe('wrap');
    expect(view.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('65');
    expect(view.getByTestId('ai-attachment-item-f3').textContent).toContain('解析失败');

    await fireEvent.click(view.getByTestId('ai-attachment-remove-f1'));
    expect(onRemoveAttachment).toHaveBeenCalledWith('f1', items[0]);

    const fileInput = view.getByTestId('ai-attachments-input') as HTMLInputElement;
    const fA = new File(['select 1;'], 'a.sql', { type: 'text/plain' });
    const fB = new File(['select 2;'], 'b.sql', { type: 'text/plain' });
    Object.defineProperty(fileInput, 'files', {
      value: [fA, fB],
      configurable: true,
    });
    await fireEvent.change(fileInput);
    expect(onAddFiles).toHaveBeenCalledTimes(1);
    expect(onAddFiles.mock.calls[0]?.[0]).toHaveLength(1);
  });

  it('drives ConfirmationCard high-risk badge, parameter list, reason note, Approve/Reject verdicts, and AIProvider telemetry (h19-10)', async () => {
    const onApprove = vi.fn();
    const onFeedback = vi.fn();

    const approveView = render(Horizon19AIHost, {
      confirmRisk: 'high',
      allowReason: true,
      onApprove,
      telemetry: { onFeedback },
    });

    const card = approveView.getByTestId('ai-confirmation-card');
    expect(card.className).toContain('provider-confirmation');
    expect(card.getAttribute('data-risk')).toBe('high');
    expect(card.getAttribute('data-status')).toBe('pending');
    expect(approveView.getByTestId('ai-confirmation-params').textContent).toContain('public.orders');

    const reasonInput = approveView.getByTestId('ai-confirmation-reason') as HTMLInputElement;
    await fireEvent.input(reasonInput, { target: { value: '窗口期低峰已核实' } });

    await fireEvent.click(approveView.getByTestId('ai-confirmation-approve'));
    expect(onApprove).toHaveBeenCalledWith({
      id: 'confirm-sql-1',
      toolName: 'db.reindex_concurrently',
      reason: '窗口期低峰已核实',
    });
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'ConfirmationCard',
      value: 'approved',
      targetId: 'confirm-sql-1',
    });
    expect(card.getAttribute('data-status')).toBe('approved');
    expect(approveView.getByTestId('ai-confirmation-verdict').textContent).toContain('已批准执行');

    cleanup();

    const onReject = vi.fn();
    const rejectView = render(Horizon19AIHost, {
      confirmRisk: 'medium',
      allowReason: false,
      onReject,
    });
    await fireEvent.click(rejectView.getByTestId('ai-confirmation-reject'));
    expect(onReject).toHaveBeenCalledWith({
      id: 'confirm-sql-1',
      toolName: 'db.reindex_concurrently',
    });
    expect(rejectView.getByTestId('ai-confirmation-card').getAttribute('data-status')).toBe('rejected');
  });
});
