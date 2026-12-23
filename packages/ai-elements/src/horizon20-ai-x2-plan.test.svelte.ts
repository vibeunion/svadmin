import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeExecutionPlanProgress,
  type ExecutionPlanStep,
} from './components/ExecutionPlanCard.svelte';
import Horizon20AIHost from './horizon20-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

const SAMPLE_STEPS: readonly ExecutionPlanStep[] = [
  { id: 's1', title: '检查只读副本延迟', status: 'completed', durationText: '120ms', badge: 'DB' },
  { id: 's2', title: '创建并发索引快照', status: 'running', description: '正在扫描分区 2/4' },
  { id: 's3', title: '切换查询路由计划', status: 'error', description: '锁超时等待重试' },
  { id: 's4', title: '归档旧索引统计', status: 'pending' },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-20 Lane 3: Pure-Tailwind 0-<style> FileCard/ThinkBlock/Sources/Branch/Metrics & ExecutionPlanCard', () => {
  it('enforces zero <style> blocks across FileCard, ThinkBlock, Sources, MessageBranch, InferenceMetricsBar, and ExecutionPlanCard', () => {
    for (const rel of [
      './components/FileCard.svelte',
      './components/ThinkBlock.svelte',
      './components/Sources.svelte',
      './components/MessageBranch.svelte',
      './components/InferenceMetricsBar.svelte',
      './components/ExecutionPlanCard.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders pure-Tailwind FileCard upload progressbar & preview, ThinkBlock duration, Sources numbered pills, MessageBranch wraparound, and InferenceMetricsBar (h20-9)', async () => {
    const onBranchChange = vi.fn();
    const onSourceClick = vi.fn();

    const view = render(Horizon20AIHost, {
      steps: SAMPLE_STEPS,
      onBranchChange,
      telemetry: { onSourceClick },
    });

    const fileCard = view.getByTestId('svadmin-file-card');
    expect(fileCard.getAttribute('data-file-status')).toBe('uploading');
    expect(view.getAllByRole('progressbar')[0]?.getAttribute('aria-valuenow')).toBe('72');

    await fireEvent.click(view.getByTestId('file-card-preview-toggle'));
    expect(view.getByTestId('file-card-preview-body').textContent).toContain('ALTER TABLE orders');

    const think = view.getByTestId('think-block');
    expect(think.getAttribute('data-state')).toBe('complete');
    expect(view.getByTestId('think-block-duration').textContent?.trim().length).toBeGreaterThan(0);
    await fireEvent.click(view.getByTestId('think-block-trigger'));
    expect(view.getByTestId('think-block-content').textContent).toContain('正在校验分区索引');

    const firstSource = view.container.querySelector<HTMLElement>('[data-source-key="doc-1"]');
    if (!firstSource) throw new Error('Expected doc-1 source item');
    expect(firstSource.textContent).toContain('1');
    await fireEvent.click(firstSource);
    expect(onSourceClick).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'Sources', sourceKey: 'doc-1' }),
    );

    const prevBranchBtn = view.getByRole('button', { name: 'Previous message branch' });
    await fireEvent.click(prevBranchBtn);
    expect(onBranchChange).toHaveBeenCalledWith(2);

    const metricsBar = view.getByTestId('inference-metrics-bar');
    expect(metricsBar.textContent).toContain('185ms');
    expect(metricsBar.textContent).toContain('60% hit');
    expect(metricsBar.textContent).toContain('$0.0042');
  });

  it('drives ExecutionPlanCard progress summary, failed step retry, plan cancel telemetry, and collapse toggle (h20-10)', async () => {
    const progress = computeExecutionPlanProgress(SAMPLE_STEPS);
    expect(progress).toEqual({
      total: 4,
      completed: 1,
      running: 1,
      failed: 1,
      percent: 25,
    });

    const onRetryStep = vi.fn();
    const onCancelPlan = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon20AIHost, {
      steps: SAMPLE_STEPS,
      onRetryStep,
      onCancelPlan,
      telemetry: { onFeedback },
    });

    const planCard = view.getByTestId('ai-execution-plan');
    expect(planCard.className).toContain('provider-execution-plan');
    expect(view.getByTestId('ai-execution-plan-count').textContent).toBe('1/4');
    expect(planCard.textContent).toContain('1 项失败');

    await fireEvent.click(view.getByTestId('ai-execution-retry-s3'));
    expect(onRetryStep).toHaveBeenCalledWith('s3', SAMPLE_STEPS[2]);

    await fireEvent.click(view.getByTestId('ai-execution-plan-cancel'));
    expect(onCancelPlan).toHaveBeenCalledWith('plan-reindex-01');
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'ExecutionPlanCard',
      value: 'cancelled',
      targetId: 'plan-reindex-01',
    });

    await fireEvent.click(view.getByTestId('ai-execution-plan-toggle'));
    expect(planCard.getAttribute('data-expanded')).toBe('false');
    expect(view.queryByTestId('ai-execution-step-s1')).toBeNull();
  });
});
