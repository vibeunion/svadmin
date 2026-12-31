/**
 * Horizon-87: 8-channel IM & plain-text fallback summarizers for
 * Cassandra, KubeVirt, Druid, and QuestDB operational widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH88EnterpriseWidget } from './openui-consumer-h88-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH87EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'cassandra-sai-ucs-tombstone-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['keyspaceTableRack'] ?? '')} (sai ${String(it['saiQueriedSstableIndexes'] ?? 0)} · tomb ${String(it['maxTombstonesScannedPerQuery'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'kubevirt-live-migration-dirty-rate-numa-card') {
    const vmis = Array.isArray(p['vmis']) ? p['vmis'] : [];
    const parts = vmis
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceVmiNodePair'] ?? '')} (dirty ${String(it['memoryDirtyRateMiBps'] ?? 0)}MiB/s · bw ${String(it['migrationThroughputMiBps'] ?? 0)}MiB/s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'druid-msq-dart-segment-cache-card') {
    const datasources = Array.isArray(p['datasources']) ? p['datasources'] : [];
    const parts = datasources
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['datasourceWorkerHistoricalGroup'] ?? '')} (mergeBuf ${String(it['dartMergeBufferUtilizationPct'] ?? 0)}% · handoff ${String(it['segmentHandoffLagSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'questdb-wal-sequencer-o3-commit-card') {
    const walTables = Array.isArray(p['walTables']) ? p['walTables'] : [];
    const parts = walTables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tablePartitionTierGroup'] ?? '')} (walRows ${String(it['uncommittedWalRows'] ?? 0)} · o3Splits ${String(it['o3PartitionSplitsPerHour'] ?? 0)}/h)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH88EnterpriseWidget(w, title);
}
