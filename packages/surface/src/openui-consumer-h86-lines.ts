/**
 * Horizon-86: 8-channel IM & plain-text fallback summarizers for
 * Kvrocks, Volcano, Amoro, and GreptimeDB operational widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH87EnterpriseWidget } from './openui-consumer-h87-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH86EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'kvrocks-rocksdb-compaction-wal-lag-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['shardNodeSlotRange'] ?? '')} (L0 ${String(it['level0SstFileCount'] ?? 0)} · wal ${String(it['walSequenceLagPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'volcano-gang-queue-hypernode-topology-card') {
    const podGroups = Array.isArray(p['podGroups']) ? p['podGroups'] : [];
    const parts = podGroups
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['queuePodGroupHyperNode'] ?? '')} (wait ${String(it['inqueueWaitSeconds'] ?? 0)}s · spill ${String(it['crossSpineTierSpillPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'amoro-self-optimizing-evaluator-lag-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['optimizerGroupCatalogTable'] ?? '')} (small ${String(it['smallFragmentFileCount'] ?? 0)} · del ${String(it['danglingDeleteRatioPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'greptimedb-mito2-region-puffin-index-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const parts = regions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['datanodeTableRegionGroup'] ?? '')} (buf ${String(it['writeBufferUsagePct'] ?? 0)}% · miss ${String(it['puffinIndexCacheMissPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH87EnterpriseWidget(w, title);
}
