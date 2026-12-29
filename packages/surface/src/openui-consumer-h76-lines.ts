/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-76+ enterprise Surface widgets,
 * keeping `openui-consumer-h65-lines.ts` cleanly below 740 lines.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH77EnterpriseWidget } from './openui-consumer-h77-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH76EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'qdrant-hnsw-quantization-recall-card') {
    const collections = Array.isArray(p['collections']) ? p['collections'] : [];
    const parts = collections
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterCollectionShardGroup'] ?? '')} (recall ${String(it['recallAt10Pct'] ?? 0)}% · scan ${String(it['unindexedPayloadScanPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'redpanda-tiered-storage-raft-cache-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterTopicPartitionRack'] ?? '')} (lag ${String(it['cloudUploadLagSec'] ?? 0)}s · cache ${String(it['localNvmeCacheHitPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'tailscale-ssh-recorder-posture-card') {
    const tailnets = Array.isArray(p['tailnets']) ? p['tailnets'] : [];
    const parts = tailnets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tailnetBastionRuleTarget'] ?? '')} (unrec ${String(it['unrecordedFailOpenSessions'] ?? 0)} · postureRej ${String(it['devicePostureRejectsPerMin'] ?? 0)}/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'starrocks-lakehouse-cn-spill-card') {
    const warehouses = Array.isArray(p['warehouses']) ? p['warehouses'] : [];
    const parts = warehouses
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['warehouseCatalogCnGroup'] ?? '')} (cache ${String(it['datacacheHitPct'] ?? 0)}% · spill ${String(it['diskSpillGbPerMin'] ?? 0)}GB/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH77EnterpriseWidget(w, title);
}
