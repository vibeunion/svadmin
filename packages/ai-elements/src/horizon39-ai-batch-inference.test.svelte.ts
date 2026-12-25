import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import BatchInferenceJobCard, {
  computeBatchInferenceSummary,
  type BatchShardEntry,
} from './components/BatchInferenceJobCard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const SAMPLE_SHARDS: readonly BatchShardEntry[] = [
  {
    id: 'sh-1',
    shardName: 'eval-part-0001.jsonl',
    state: 'succeeded',
    completedRequests: 500,
    totalRequests: 500,
    failedRequests: 0,
    inputTokens: 420_000,
    outputTokens: 110_000,
  },
  {
    id: 'sh-2',
    shardName: 'eval-part-0002.jsonl',
    state: 'running',
    completedRequests: 250,
    totalRequests: 500,
    failedRequests: 5,
    inputTokens: 210_000,
    outputTokens: 52_000,
  },
  {
    id: 'sh-3',
    shardName: 'eval-part-0003.jsonl',
    state: 'failed',
    completedRequests: 50,
    totalRequests: 200,
    failedRequests: 19,
    inputTokens: 45_000,
    outputTokens: 8_000,
    errorReason: 'Context length exceeded on line 84',
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-39 Wave 3: Zero-<style> Pure-Tailwind BatchInferenceJobCard', () => {
  it('enforces <= 800L, zero-<style>, zero raw Tailwind palettes, and zero hardcoded #hex/rgb literals', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/BatchInferenceJobCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic offline batch JSONL progress, token throughput, error rate & SLA discount metrics', () => {
    const summary = computeBatchInferenceSummary({
      status: 'in-progress',
      shards: SAMPLE_SHARDS,
      estimatedCostUsd: 18.456,
      discountSavedUsd: 18.456,
    });
    expect(summary).toEqual({
      status: 'in-progress',
      totalShards: 3,
      succeededShardCount: 1,
      runningShardCount: 1,
      failedShardCount: 1,
      totalRequests: 1200,
      completedRequests: 800,
      failedRequests: 24,
      completionPercent: 66.7,
      errorRatePercent: 2,
      totalInputTokens: 675_000,
      totalOutputTokens: 170_000,
      estimatedCostUsd: 18.46,
      discountSavedUsd: 18.46,
    });
  });

  it('renders shard filter tabs, triggers inspect/retry/cancel/download callbacks, and respects collapsible toggle', async () => {
    const onRetryFailedShards = vi.fn();
    const onCancelJob = vi.fn();
    const onInspectShard = vi.fn();
    const onDownloadOutput = vi.fn();

    const providerView = render(AIProvider, {
      props: {
        locale: 'zh-CN',
        children: undefined,
      },
    });
    providerView.unmount();

    const activeCard = render(BatchInferenceJobCard, {
      props: {
        batchId: 'batch-job-39',
        title: 'Nightly Legal Clause Extraction Batch',
        modelId: 'claude-3-7-sonnet-batch',
        provider: 'anthropic-batches',
        slaWindow: '24h-50pct-off',
        status: 'in-progress',
        estimatedCostUsd: 14.5,
        discountSavedUsd: 14.5,
        shards: SAMPLE_SHARDS,
        onRetryFailedShards,
        onCancelJob,
        onInspectShard,
        onDownloadOutput,
      },
    });

    expect(activeCard.getByTestId('ai-batch-inference-job-card')).toBeTruthy();
    expect(activeCard.getByTestId('ai-batch-inference-failed-badge').textContent).toContain('24 ERR (2%)');

    await fireEvent.click(activeCard.getByTestId('ai-batch-inference-inspect-sh-1'));
    expect(onInspectShard).toHaveBeenCalledWith('sh-1', 'batch-job-39');

    await fireEvent.click(activeCard.getByTestId('ai-batch-inference-filter-failed'));
    expect(activeCard.queryByTestId('ai-batch-inference-shard-sh-1')).toBeNull();
    expect(activeCard.getByTestId('ai-batch-inference-shard-sh-3')).toBeTruthy();

    await fireEvent.click(activeCard.getByTestId('ai-batch-inference-retry-btn'));
    expect(onRetryFailedShards).toHaveBeenCalledWith('batch-job-39');

    await fireEvent.click(activeCard.getByTestId('ai-batch-inference-cancel-btn'));
    expect(onCancelJob).toHaveBeenCalledWith('batch-job-39');
    expect(activeCard.queryByTestId('ai-batch-inference-download-btn')).toBeNull();

    await fireEvent.click(activeCard.getByTestId('ai-batch-inference-toggle'));
    expect(activeCard.queryByTestId('ai-batch-inference-retry-btn')).toBeNull();
    activeCard.unmount();

    const completedCard = render(BatchInferenceJobCard, {
      props: {
        batchId: 'batch-job-done',
        title: 'Completed Eval Batch',
        status: 'completed',
        shards: SAMPLE_SHARDS.slice(0, 1),
        onDownloadOutput,
      },
    });
    await fireEvent.click(completedCard.getByTestId('ai-batch-inference-download-btn'));
    expect(onDownloadOutput).toHaveBeenCalledWith('batch-job-done');
  });
});
