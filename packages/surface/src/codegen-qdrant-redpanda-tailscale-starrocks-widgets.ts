/**
 * Horizon-76: Zero-<style> Svelte 5 codegen emitter for
 * QdrantHnswQuantizationRecallCard, RedpandaTieredStorageRaftCacheCard,
 * TailscaleSshRecorderPostureCard, and StarrocksLakehouseCnSpillCard.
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

export function renderQdrantRedpandaTailscaleStarrocksWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'qdrant-hnsw-quantization-recall-card') {
    const collections = Array.isArray(p['collections']) ? p['collections'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="qdrant-hnsw-quantization-recall-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of collections) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterCollectionShardGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`recall ${String(it['recallAt10Pct'] ?? 0)}% · scan ${String(it['unindexedPayloadScanPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'redpanda-tiered-storage-raft-cache-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="redpanda-tiered-storage-raft-cache-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of clusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterTopicPartitionRack'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(it['cloudUploadLagSec'] ?? 0)}s · cache ${String(it['localNvmeCacheHitPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'tailscale-ssh-recorder-posture-card') {
    const tailnets = Array.isArray(p['tailnets']) ? p['tailnets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tailscale-ssh-recorder-posture-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tailnets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['tailnetBastionRuleTarget'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`unrec ${String(it['unrecordedFailOpenSessions'] ?? 0)} · postureRej ${String(it['devicePostureRejectsPerMin'] ?? 0)}/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'starrocks-lakehouse-cn-spill-card') {
    const warehouses = Array.isArray(p['warehouses']) ? p['warehouses'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="starrocks-lakehouse-cn-spill-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of warehouses) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['warehouseCatalogCnGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`cache ${String(it['datacacheHitPct'] ?? 0)}% · spill ${String(it['diskSpillGbPerMin'] ?? 0)}GB/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
