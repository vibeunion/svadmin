import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ContextCacheMetricsCard,
  computeContextCacheSummary,
} from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-34 Lane 3: Pure-Tailwind Zero-<style> ContextCacheMetricsCard', () => {
  it('enforces zero <style> block, zero raw Tailwind palettes, zero hardcoded #hex/rgb(), and <= 800 lines', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/ContextCacheMetricsCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic prompt prefix & KV cache hit ratios, effective billable tokens, and segment counts', () => {
    expect(
      computeContextCacheSummary({
        cachedReadTokens: 80_000,
        cacheWriteTokens: 10_000,
        uncachedInputTokens: 10_000,
        savedUsd: 0.216,
        ttftSavedMs: 1240,
        segments: [
          { id: 's1', label: 'System Catalog', tokens: 60_000, state: 'hit' },
          { id: 's2', label: 'Tool Schemas', tokens: 20_000, state: 'hit' },
          { id: 's3', label: 'History Prefix', tokens: 10_000, state: 'write' },
          { id: 's4', label: 'Stale Turn', tokens: 4_000, state: 'expired' },
        ],
      }),
    ).toEqual({
      totalPromptTokens: 100_000,
      hitRatePercent: 80,
      writeSharePercent: 10,
      uncachedSharePercent: 10,
      effectiveBillableTokens: 30_500,
      expiredSegmentsCount: 1,
      bypassedSegmentsCount: 0,
      netSavedUsd: 0.216,
      ttftSavedMs: 1240,
    });

    expect(
      computeContextCacheSummary({
        cachedReadTokens: 0,
        cacheWriteTokens: 0,
        uncachedInputTokens: 0,
      }),
    ).toEqual({
      totalPromptTokens: 0,
      hitRatePercent: 0,
      writeSharePercent: 0,
      uncachedSharePercent: 0,
      effectiveBillableTokens: 0,
      expiredSegmentsCount: 0,
      bypassedSegmentsCount: 0,
      netSavedUsd: 0,
      ttftSavedMs: 0,
    });
  });

  it('renders stacked token meter, breakpoint segment filter tabs, and dispatches warm/purge actions', async () => {
    const onWarmCache = vi.fn();
    const onPurgeCache = vi.fn();

    const view = render(ContextCacheMetricsCard, {
      props: {
        cacheKey: 'ck-openui-v1',
        title: 'Prompt Prefix KV Cache',
        modelId: 'claude-sonnet-4-6',
        mode: 'ephemeral-1h',
        cachedReadTokens: 75_000,
        cacheWriteTokens: 15_000,
        uncachedInputTokens: 10_000,
        savedUsd: 0.1845,
        ttftSavedMs: 940,
        segments: [
          {
            id: 'seg-sys',
            label: 'OpenUI 111-Widget Contract',
            tokens: 75_000,
            state: 'hit',
            ttlRemainingSeconds: 3120,
          },
          {
            id: 'seg-rag',
            label: 'Workspace Policy Chunk',
            tokens: 15_000,
            state: 'write',
            ttlRemainingSeconds: 3600,
          },
          {
            id: 'seg-old',
            label: 'Prior Session Snapshot',
            tokens: 8_000,
            state: 'expired',
          },
        ],
        onWarmCache,
        onPurgeCache,
      },
    });

    expect(
      view.getByTestId('ai-context-cache-metrics-card').getAttribute('data-cache-mode'),
    ).toBe('ephemeral-1h');
    expect(view.getByTestId('ai-context-cache-hit-badge').textContent).toContain('75%');
    expect(view.getByTestId('ai-context-cache-segment-seg-sys')).toBeTruthy();
    expect(view.getByTestId('ai-context-cache-segment-seg-old')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-context-cache-filter-expired'));
    expect(view.queryByTestId('ai-context-cache-segment-seg-sys')).toBeNull();
    expect(view.getByTestId('ai-context-cache-segment-seg-old')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-context-cache-warm-btn'));
    expect(onWarmCache).toHaveBeenCalledWith('ck-openui-v1');

    await fireEvent.click(view.getByTestId('ai-context-cache-purge-btn'));
    expect(onPurgeCache).toHaveBeenCalledWith('ck-openui-v1');
  });
});
