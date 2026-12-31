/**
 * Horizon-88: Zero-<style> Svelte 5 codegen emitter for
 * FluidTieredCacheFuseHealthCard, FlussArrowTabletIsrTieringLagCard,
 * OpencostFocusIdleReconciliationCard, and VictorialogsStreamCardinalityBloomCacheCard.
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

export function renderFluidFlussOpencostVictorialogsWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'fluid-tiered-cache-fuse-health-card') {
    const datasets = Array.isArray(p['datasets']) ? p['datasets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="fluid-tiered-cache-fuse-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of datasets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['datasetRuntimeNamespace'] ?? ''))}</span><span>shm=${escapeSvelteText(String(it['memQuotaRatioPct'] ?? 0))}% · hit=${escapeSvelteText(String(it['cacheHitRatioPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'fluss-arrow-tablet-isr-tiering-lag-card') {
    const tablets = Array.isArray(p['tablets']) ? p['tablets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="fluss-arrow-tablet-isr-tiering-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tablets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['tableBucketTabletServer'] ?? ''))}</span><span>underISR=${escapeSvelteText(String(it['underMinIsrTablets'] ?? 0))} · lakeLag=${escapeSvelteText(String(it['lakehouseFreshnessLagSec'] ?? 0))}s</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'opencost-focus-idle-reconciliation-card') {
    const allocations = Array.isArray(p['allocations']) ? p['allocations'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="opencost-focus-idle-reconciliation-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of allocations) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['clusterNamespaceNodePool'] ?? ''))}</span><span>skew=${escapeSvelteText(String(it['shortPodSkewPct'] ?? 0))}% · focusDrift=${escapeSvelteText(String(it['focusInvoiceDriftPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'victorialogs-stream-cardinality-bloom-cache-card') {
    const streams = Array.isArray(p['streams']) ? p['streams'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="victorialogs-stream-cardinality-bloom-cache-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of streams) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['tenantProjectPartition'] ?? ''))}</span><span>streams=${escapeSvelteText(String(it['activeStreamsPerTenant'] ?? 0))} · disk=${escapeSvelteText(String(it['retentionDiskUsagePct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
