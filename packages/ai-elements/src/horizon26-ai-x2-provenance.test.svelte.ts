import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeRetrievalProvenanceSummary } from './components/RetrievalProvenanceCard.svelte';
import Horizon26AIHost from './horizon26-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');
const RAW_PALETTE_RE =
  /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-26 Lane 3: Zero-<style>/Zero-Palette RetrievalProvenanceCard', () => {
  it('enforces zero <style> blocks, zero hardcoded colors/rgba(), and zero raw Tailwind palettes on RetrievalProvenanceCard', () => {
    const src = readFile('./components/RetrievalProvenanceCard.svelte');
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(src).not.toMatch(/\brgba?\(/iu);
    expect(src).not.toMatch(RAW_PALETTE_RE);
  });

  it('computes provenance grounding counts, token totals, top score, and cited average score accurately', () => {
    const summary = computeRetrievalProvenanceSummary([
      { id: 'c1', title: 'Doc A', status: 'cited', score: 0.8, rerankScore: 0.94, tokenCount: 200 },
      { id: 'c2', title: 'Doc B', status: 'cited', score: 0.86, tokenCount: 150 },
      { id: 'c3', title: 'Doc C', status: 'filtered', score: 0.35, tokenCount: 90 },
      { id: 'c4', title: 'Doc D', status: 'stale', score: 0.62, tokenCount: 60 },
    ]);

    expect(summary).toEqual({
      total: 4,
      cited: 2,
      supporting: 0,
      filtered: 1,
      stale: 1,
      totalTokens: 500,
      topScore: 0.94,
      avgCitedScore: 0.9,
    });
  });

  it('renders RetrievalProvenanceCard with AIProvider zh-CN locale, semantic slots, grounding filter tabs, excerpt preview, and source/requery telemetry', async () => {
    const onSelectChunk = vi.fn();
    const onRequery = vi.fn();
    const onSourceClick = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon26AIHost, {
      locale: 'zh-CN',
      onSelectChunk,
      onRequery,
      telemetry: { onSourceClick, onFeedback },
      slotClasses: { summary: 'custom-provenance-summary' },
    });

    const root = view.getByTestId('ai-retrieval-provenance-card');
    expect(root.className).toContain('provider-provenance-root');
    expect(root.getAttribute('data-strategy')).toBe('hybrid');
    expect(view.getByTestId('ai-provenance-strategy').textContent).toContain('混合检索');
    expect(view.getByTestId('ai-provenance-summary').className).toContain('custom-provenance-summary');

    await fireEvent.click(view.getByTestId('ai-provenance-excerpt-btn-chk-rls'));
    expect(view.getByTestId('ai-provenance-excerpt-chk-rls').textContent).toContain(
      'FORCE ROW LEVEL SECURITY',
    );

    await fireEvent.click(view.getByTestId('ai-provenance-select-chk-rls'));
    expect(onSelectChunk).toHaveBeenCalledWith(
      'chk-rls',
      expect.objectContaining({ id: 'chk-rls', collection: 'sec-handbook' }),
    );
    expect(onSourceClick).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'RetrievalProvenanceCard',
        sourceKey: 'chk-rls',
        url: 'https://docs.internal/sec/rls-v3',
      }),
    );

    await fireEvent.click(view.getByTestId('ai-provenance-filter-cited'));
    expect(view.queryByTestId('ai-provenance-chunk-chk-rls')).not.toBeNull();
    expect(view.queryByTestId('ai-provenance-chunk-chk-legacy')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-provenance-requery'));
    expect(onRequery).toHaveBeenCalledWith('多租户 RLS 强制隔离与配额告警阈值');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'RetrievalProvenanceCard',
        value: 'requery',
        targetId: 'qry-rag-01',
      }),
    );
  });
});
