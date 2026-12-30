/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-84+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH85EnterpriseWidget } from './openui-consumer-h85-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH84EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'flux-oci-cosign-drift-remediation-card') {
    const reconcilers = Array.isArray(p['reconcilers']) ? p['reconcilers'] : [];
    const parts = reconcilers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterNamespaceWorkload'] ?? '')} (lag ${String(it['reconcileLagSeconds'] ?? 0)}s · drift ${String(it['driftedResourceCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'lancedb-v2-fragment-compaction-retention-card') {
    const datasets = Array.isArray(p['datasets']) ? p['datasets'] : [];
    const parts = datasets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tableUriPartitionShard'] ?? '')} (frags ${String(it['uncompactedSmallFragmentCount'] ?? 0)} · tomb ${String(it['deletionTombstoneRatioPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'valkey-eviction-defrag-replbuffer-acl-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['shardPrimaryReplicaPair'] ?? '')} (mem ${String(it['usedMemoryRatioPct'] ?? 0)}% · repl ${String(it['replicaBufferUtilizationPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'flink-forst-disaggregated-watermark-idleness-card') {
    const operators = Array.isArray(p['operators']) ? p['operators'] : [];
    const parts = operators
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['jobOperatorSubtaskGroup'] ?? '')} (hit ${String(it['forstBlockCacheHitRatePct'] ?? 0)}% · idle ${String(it['idlePartitionFrozenWatermarkSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH85EnterpriseWidget(w, title);
}
