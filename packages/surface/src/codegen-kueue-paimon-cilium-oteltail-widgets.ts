/**
 * Horizon-83: Zero-<style> Svelte 5 codegen emitter for
 * KueueMultikueueTasDispatcherLagCard, PaimonDeletionVectorLookupCacheCard,
 * CiliumWireguardStrictmodeDnsProxyCard, and OtelTailSamplingTraceidRoutingCard.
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

export function renderKueuePaimonCiliumOteltailWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'kueue-multikueue-tas-dispatcher-lag-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kueue-multikueue-tas-dispatcher-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of clusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['managerQueueWorkerCluster'] ?? ''))}</span><span>lag=${escapeSvelteText(String(it['dispatchSyncLagMs'] ?? 0))}ms · tasSwap=${escapeSvelteText(String(it['tasPendingReplacementPods'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'paimon-deletion-vector-lookup-cache-card') {
    const buckets = Array.isArray(p['buckets']) ? p['buckets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="paimon-deletion-vector-lookup-cache-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of buckets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['catalogDatabaseBucketTable'] ?? ''))}</span><span>runs=${escapeSvelteText(String(it['activeSortedRunCount'] ?? 0))} · disk=${escapeSvelteText(String(it['lookupLocalDiskUsagePct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cilium-wireguard-strictmode-dns-proxy-card') {
    const segments = Array.isArray(p['segments']) ? p['segments'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cilium-wireguard-strictmode-dns-proxy-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of segments) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['nodeTunnelPeerSegment'] ?? ''))}</span><span>drops=${escapeSvelteText(String(it['unencryptedStrictDropCount'] ?? 0))} · dnsP99=${escapeSvelteText(String(it['dnsProxyP99LatencyMs'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'otel-tail-sampling-traceid-routing-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="otel-tail-sampling-traceid-routing-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pipelines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['collectorTierPipelineGroup'] ?? ''))}</span><span>buf=${escapeSvelteText(String(it['activeTraceBufferOccupancyPct'] ?? 0))}% · heap=${escapeSvelteText(String(it['memoryLimiterHeapUsagePct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
