/**
 * Horizon-79: Zero-<style> Svelte 5 codegen emitter for
 * KueueClusterqueueGpuCohortPreemptionCard, LmcacheDisaggregatedKvOffloadTransferCard,
 * TurbopufferObjectStorageAnnCacheTemperatureCard, and FeastOnlineFeatureStoreFreshnessDriftCard.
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

export function renderKueueLmcacheTurbopufferFeastWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'kueue-clusterqueue-gpu-cohort-preemption-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kueue-clusterqueue-gpu-cohort-preemption-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of queues) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['cohortClusterQueueFlavor'] ?? ''))}</span><span class="font-mono text-muted-foreground">borrow ${escapeSvelteText(String(it['borrowedQuotaUtilizationPct'] ?? 0))}% · wait ${escapeSvelteText(String(it['pendingGangWaitSec'] ?? 0))}s</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'lmcache-disaggregated-kv-offload-transfer-card') {
    const channels = Array.isArray(p['channels']) ? p['channels'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="lmcache-disaggregated-kv-offload-transfer-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of channels) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['prefillDecodePoolChannel'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(String(it['rdmaTransferBandwidthGbps'] ?? 0))}Gbps · hit ${escapeSvelteText(String(it['remoteKvPrefixHitPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'turbopuffer-object-storage-ann-cache-temperature-card') {
    const namespaces = Array.isArray(p['namespaces']) ? p['namespaces'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="turbopuffer-object-storage-ann-cache-temperature-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of namespaces) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceRegionStorageBucket'] ?? ''))}</span><span class="font-mono text-muted-foreground">nvmeHit ${escapeSvelteText(String(it['nvmeCentroidCacheHitPct'] ?? 0))}% · coldP99 ${escapeSvelteText(String(it['coldObjectQueryP99Ms'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'feast-online-feature-store-freshness-drift-card') {
    const featureViews = Array.isArray(p['featureViews']) ? p['featureViews'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="feast-online-feature-store-freshness-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of featureViews) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['projectFeatureViewOnlineStore'] ?? ''))}</span><span class="font-mono text-muted-foreground">lag ${escapeSvelteText(String(it['materializationFreshnessLagSec'] ?? 0))}s · psi ${escapeSvelteText(String(it['populationStabilityPsiScore'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
