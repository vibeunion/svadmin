/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-83+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH84EnterpriseWidget } from './openui-consumer-h84-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH83EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'kueue-multikueue-tas-dispatcher-lag-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['managerQueueWorkerCluster'] ?? '')} (lag ${String(it['dispatchSyncLagMs'] ?? 0)}ms · tasSwap ${String(it['tasPendingReplacementPods'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'paimon-deletion-vector-lookup-cache-card') {
    const buckets = Array.isArray(p['buckets']) ? p['buckets'] : [];
    const parts = buckets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogDatabaseBucketTable'] ?? '')} (runs ${String(it['activeSortedRunCount'] ?? 0)} · disk ${String(it['lookupLocalDiskUsagePct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cilium-wireguard-strictmode-dns-proxy-card') {
    const segments = Array.isArray(p['segments']) ? p['segments'] : [];
    const parts = segments
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['nodeTunnelPeerSegment'] ?? '')} (drops ${String(it['unencryptedStrictDropCount'] ?? 0)} · dnsP99 ${String(it['dnsProxyP99LatencyMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'otel-tail-sampling-traceid-routing-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const parts = pipelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['collectorTierPipelineGroup'] ?? '')} (buf ${String(it['activeTraceBufferOccupancyPct'] ?? 0)}% · heap ${String(it['memoryLimiterHeapUsagePct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH84EnterpriseWidget(w, title);
}
