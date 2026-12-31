/**
 * Horizon-88: 8-channel IM & plain-text fallback summarizers for
 * CNCF Fluid, Apache Fluss, CNCF OpenCost, and VictoriaLogs operational widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH89EnterpriseWidget } from './openui-consumer-h89-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH88EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'fluid-tiered-cache-fuse-health-card') {
    const datasets = Array.isArray(p['datasets']) ? p['datasets'] : [];
    const parts = datasets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['datasetRuntimeNamespace'] ?? '')} (shm ${String(it['memQuotaRatioPct'] ?? 0)}% · hit ${String(it['cacheHitRatioPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'fluss-arrow-tablet-isr-tiering-lag-card') {
    const tablets = Array.isArray(p['tablets']) ? p['tablets'] : [];
    const parts = tablets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tableBucketTabletServer'] ?? '')} (underISR ${String(it['underMinIsrTablets'] ?? 0)} · lakeLag ${String(it['lakehouseFreshnessLagSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'opencost-focus-idle-reconciliation-card') {
    const allocations = Array.isArray(p['allocations']) ? p['allocations'] : [];
    const parts = allocations
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterNamespaceNodePool'] ?? '')} (skew ${String(it['shortPodSkewPct'] ?? 0)}% · focusDrift ${String(it['focusInvoiceDriftPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'victorialogs-stream-cardinality-bloom-cache-card') {
    const streams = Array.isArray(p['streams']) ? p['streams'] : [];
    const parts = streams
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tenantProjectPartition'] ?? '')} (streams ${String(it['activeStreamsPerTenant'] ?? 0)} · disk ${String(it['retentionDiskUsagePct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH89EnterpriseWidget(w, title);
}
