/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-79+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH80EnterpriseWidget } from './openui-consumer-h80-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH79EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'kueue-clusterqueue-gpu-cohort-preemption-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = queues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['cohortClusterQueueFlavor'] ?? '')} (borrow ${String(it['borrowedQuotaUtilizationPct'] ?? 0)}% · gangWait ${String(it['pendingGangWaitSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'lmcache-disaggregated-kv-offload-transfer-card') {
    const channels = Array.isArray(p['channels']) ? p['channels'] : [];
    const parts = channels
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['prefillDecodePoolChannel'] ?? '')} (${String(it['rdmaTransferBandwidthGbps'] ?? 0)}Gbps · hit ${String(it['remoteKvPrefixHitPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'turbopuffer-object-storage-ann-cache-temperature-card') {
    const namespaces = Array.isArray(p['namespaces']) ? p['namespaces'] : [];
    const parts = namespaces
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceRegionStorageBucket'] ?? '')} (nvmeHit ${String(it['nvmeCentroidCacheHitPct'] ?? 0)}% · coldP99 ${String(it['coldObjectQueryP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'feast-online-feature-store-freshness-drift-card') {
    const featureViews = Array.isArray(p['featureViews']) ? p['featureViews'] : [];
    const parts = featureViews
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['projectFeatureViewOnlineStore'] ?? '')} (lag ${String(it['materializationFreshnessLagSec'] ?? 0)}s · psi ${String(it['populationStabilityPsiScore'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH80EnterpriseWidget(w, title);
}
