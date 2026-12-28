/**
 * Horizon-73: Zero-<style> Svelte 5 codegen emitter for KarpenterNodepoolDisruptionBudgetCard,
 * ThanosCompactorBlockDownsampleCard, OpenfgaZanzibarTupleCheckLatencyCard, and
 * DeltalakeLiquidClusteringVacuumCard.
 */

import type { SurfaceWidget } from './types.js';

function escapeSvelteText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderKarpenterThanosOpenfgaDeltalakeWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'karpenter-nodepool-disruption-budget-card') {
    const nodepools = Array.isArray(p['nodepools']) ? p['nodepools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="karpenter-nodepool-disruption-budget-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of nodepools) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterNodepoolInstanceFamily'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`underutil ${String(it['underutilizedNodesPct'] ?? 0)}% · pdbBlock ${String(it['pdbBlockedEvictionsCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'thanos-compactor-block-downsample-card') {
    const buckets = Array.isArray(p['buckets']) ? p['buckets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="thanos-compactor-block-downsample-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of buckets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['bucketTenantCompactorShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`rawBlocks ${String(it['pendingRawBlocksCount'] ?? 0)} · lag ${String(it['downsampleLagHours'] ?? 0)}h`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'openfga-zanzibar-tuple-check-latency-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="openfga-zanzibar-tuple-check-latency-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of stores) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['storeAuthorizationModelRelation'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`checkP99 ${String(it['checkLatencyP99Ms'] ?? 0)}ms · hops ${String(it['maxGraphResolutionHops'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'deltalake-liquid-clustering-vacuum-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="deltalake-liquid-clustering-vacuum-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['catalogSchemaDeltaTable'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`unclustered ${String(it['unclusteredDataPct'] ?? 0)}% · dvBloat ${String(it['deletionVectorBloatPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
