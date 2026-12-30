/**
 * Horizon-78: Zero-<style> Svelte 5 codegen emitter for
 * KserveInferenceGraphCanaryGpuCard, RisingwaveStreamingBarrierStateLagCard,
 * NeonPageserverWalSafekeeperLagCard, and JuicefsMetadataTikvBlockCacheCard.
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

export function renderKserveRisingwaveNeonJuicefsWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'kserve-inference-graph-canary-gpu-card') {
    const services = Array.isArray(p['services']) ? p['services'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kserve-inference-graph-canary-gpu-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of services) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceIsvcCanaryRoute'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`canary ${String(it['canaryTrafficWeightPct'] ?? 0)}% · gpuQ ${String(it['gpuKvQueueSaturationPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'risingwave-streaming-barrier-state-lag-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="risingwave-streaming-barrier-state-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pipelines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterMvFragmentGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`barrier ${String(it['barrierIntervalLagMs'] ?? 0)}ms · l0 ${String(it['hummockL0SublevelCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'neon-pageserver-wal-safekeeper-lag-card') {
    const timelines = Array.isArray(p['timelines']) ? p['timelines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="neon-pageserver-wal-safekeeper-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of timelines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['projectBranchTimelineShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`walLag ${String(it['safekeeperWalReplayLagMb'] ?? 0)}MB · p99 ${String(it['getpageP99LatencyMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'juicefs-metadata-tikv-block-cache-card') {
    const volumes = Array.isArray(p['volumes']) ? p['volumes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="juicefs-metadata-tikv-block-cache-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of volumes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['volumeMetaEngineMountGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`metaP99 ${String(it['metaTxnP99LatencyMs'] ?? 0)}ms · hit ${String(it['blockCacheHitPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
