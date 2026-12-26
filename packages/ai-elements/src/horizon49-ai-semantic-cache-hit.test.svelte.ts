import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiSemanticCacheHitCard,
  computeAiSemanticCacheSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-49 Lane 3: AiSemanticCacheHitCard Enterprise LLM Semantic & Prefix KV-Cache Governance', () => {
  it('computes hit rate, token cost savings, TTFT average, and cross-tenant leak posture', () => {
    const summary = computeAiSemanticCacheSummary({
      posture: 'isolation-fenced',
      similarityThreshold: 0.96,
      clusters: [
        {
          id: 'c1',
          routeKey: 'chat/enterprise-rag',
          tier: 'exact-prefix-kv',
          tenantScoped: true,
          hitCount: 720,
          totalRequests: 900,
          cosineSimilarityFloor: 1,
          savedCostUsd: 48.4,
          avgCachedTtftMs: 95,
          verdict: 'high-yield-isolated',
        },
        {
          id: 'c2',
          routeKey: 'chat/shared-global',
          tier: 'vector-semantic',
          tenantScoped: false,
          hitCount: 80,
          totalRequests: 100,
          cosineSimilarityFloor: 0.91,
          savedCostUsd: 11.6,
          avgCachedTtftMs: 135,
          verdict: 'cross-tenant-risk',
        },
      ],
    });

    expect(summary.overallHitRatePct).toBe(80);
    expect(summary.totalSavedCostUsd).toBe(60);
    expect(summary.avgCachedTtftMs).toBe(115);
    expect(summary.unscopedLeakCount).toBe(1);
    expect(summary.driftClusterCount).toBe(1);
    expect(summary.servingSafe).toBe(false);
  });

  it('renders AiSemanticCacheHitCard, filters clusters, and invokes governance callbacks', async () => {
    const onPurge = vi.fn();
    const onPartition = vi.fn();
    const onTighten = vi.fn();
    const onInspect = vi.fn();

    render(AiSemanticCacheHitCard, {
      cacheNamespace: 'ns-prod-gateway',
      title: 'Gateway Prompt & Semantic Cache Governance',
      posture: 'similarity-drift-watch',
      similarityThreshold: 0.96,
      onPurgeDriftedClusters: onPurge,
      onEnforceTenantPartition: onPartition,
      onTightenThreshold: onTighten,
      onInspectCluster: onInspect,
      clusters: [
        {
          id: 'c-kv',
          routeKey: 'support-copilot',
          tier: 'exact-prefix-kv',
          tenantScoped: true,
          hitCount: 400,
          totalRequests: 500,
          cosineSimilarityFloor: 1,
          savedCostUsd: 22.5,
          avgCachedTtftMs: 88,
          verdict: 'high-yield-isolated',
        },
        {
          id: 'c-vec',
          routeKey: 'billing-faq-semantic',
          tier: 'vector-semantic',
          tenantScoped: true,
          hitCount: 300,
          totalRequests: 500,
          cosineSimilarityFloor: 0.94,
          savedCostUsd: 17.5,
          avgCachedTtftMs: 120,
          verdict: 'drift-near-threshold',
        },
      ],
    });

    expect(screen.getByTestId('semantic-cache-hit-rate').textContent).toBe('70%');
    expect(screen.getByTestId('semantic-cache-saved-usd').textContent).toBe('$40');

    await fireEvent.click(screen.getByTestId('semantic-cache-tab-semantic'));
    expect(screen.queryByTestId('semantic-cache-item-c-kv')).toBeNull();
    expect(screen.getByTestId('semantic-cache-item-c-vec')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('semantic-cache-item-c-vec'));
    expect(onInspect).toHaveBeenCalledWith('c-vec', 'ns-prod-gateway');

    await fireEvent.click(screen.getByTestId('semantic-cache-tighten-btn'));
    expect(onTighten).toHaveBeenCalledWith('ns-prod-gateway');

    await fireEvent.click(screen.getByTestId('semantic-cache-partition-btn'));
    expect(onPartition).toHaveBeenCalledWith('ns-prod-gateway');

    await fireEvent.click(screen.getByTestId('semantic-cache-purge-btn'));
    expect(onPurge).toHaveBeenCalledWith('ns-prod-gateway');
  });
});
