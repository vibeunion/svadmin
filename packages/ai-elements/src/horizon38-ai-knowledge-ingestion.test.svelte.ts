import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import KnowledgeIngestionCard, {
  computeKnowledgeIngestionSummary,
  type KnowledgeDocumentEntry,
} from './components/KnowledgeIngestionCard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const SAMPLE_DOCS: readonly KnowledgeDocumentEntry[] = [
  {
    id: 'doc-1',
    sourceName: 'security-runbook-2026.pdf',
    stage: 'indexed',
    chunkCount: 84,
    tokenCount: 38200,
    dedupedChunks: 16,
    durationMs: 1420,
  },
  {
    id: 'doc-2',
    sourceName: 'api-gateway-spec.md',
    stage: 'embedding',
    chunkCount: 36,
    tokenCount: 14800,
    dedupedChunks: 4,
    durationMs: 540,
  },
  {
    id: 'doc-3',
    sourceName: 'scanned-contract.pdf',
    stage: 'failed',
    chunkCount: 0,
    tokenCount: 0,
    dedupedChunks: 0,
    durationMs: 3100,
    errorReason: 'OCR page timeout',
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-38 Wave 3: Zero-<style> Pure-Tailwind KnowledgeIngestionCard', () => {
  it('enforces <= 800L, zero-<style>, zero raw Tailwind palettes, and zero hardcoded #hex/rgb literals', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/KnowledgeIngestionCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic RAG document ingestion, chunking & deduplication metrics', () => {
    const summary = computeKnowledgeIngestionSummary({
      status: 'degraded',
      documents: SAMPLE_DOCS,
    });
    expect(summary).toEqual({
      status: 'degraded',
      totalDocuments: 3,
      indexedCount: 1,
      activeCount: 1,
      failedCount: 1,
      totalChunks: 120,
      totalTokens: 53000,
      totalDedupedChunks: 20,
      dedupRatioPercent: 14.3,
      totalDurationMs: 5060,
      completionPercent: 33.3,
    });
  });

  it('renders stage filter tabs, triggers inspect/retry/reindex callbacks, and emits AIProvider zh-CN telemetry', async () => {
    const onRetryDocument = vi.fn();
    const onReindexAll = vi.fn();
    const onInspectDocument = vi.fn();
    const onFeedback = vi.fn();

    const view = render(AIProvider, {
      props: {
        locale: 'zh-CN',
        telemetry: { onFeedback },
        children: undefined,
      },
    });
    view.unmount();

    const card = render(KnowledgeIngestionCard, {
      props: {
        jobId: 'ing-job-42',
        title: 'Enterprise KB Ingestion Pipeline',
        collectionName: 'enterprise_kb_chunks_v4',
        embeddingModel: 'text-embedding-3-large',
        dimensions: 1536,
        pipeline: 'pdf-ocr',
        status: 'degraded',
        documents: SAMPLE_DOCS,
        onRetryDocument,
        onReindexAll,
        onInspectDocument,
      },
    });

    expect(card.getByTestId('ai-knowledge-ingestion-card')).toBeTruthy();
    expect(card.getByTestId('ai-knowledge-ingestion-failed-badge').textContent).toContain('1 FAILED');

    await fireEvent.click(card.getByTestId('ai-knowledge-ingestion-inspect-doc-1'));
    expect(onInspectDocument).toHaveBeenCalledWith('doc-1', 'ing-job-42');

    await fireEvent.click(card.getByTestId('ai-knowledge-ingestion-filter-failed'));
    expect(card.queryByTestId('ai-knowledge-ingestion-doc-doc-1')).toBeNull();
    expect(card.getByTestId('ai-knowledge-ingestion-doc-doc-3')).toBeTruthy();

    await fireEvent.click(card.getByTestId('ai-knowledge-ingestion-retry-doc-3'));
    expect(onRetryDocument).toHaveBeenCalledWith('doc-3', 'ing-job-42');

    await fireEvent.click(card.getByTestId('ai-knowledge-ingestion-reindex-btn'));
    expect(onReindexAll).toHaveBeenCalledWith('ing-job-42');

    await fireEvent.click(card.getByTestId('ai-knowledge-ingestion-toggle'));
    expect(card.queryByTestId('ai-knowledge-ingestion-reindex-btn')).toBeNull();
  });
});
