/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-77+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH78EnterpriseWidget } from './openui-consumer-h78-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH77EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'tensorrt-llm-inflight-kvcache-batch-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const parts = engines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterEngineTpGroup'] ?? '')} (kv ${String(it['kvCacheUsedPct'] ?? 0)}% · evict ${String(it['inflightEvictedReqsPerMin'] ?? 0)}/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'vespa-proton-hnsw-feed-block-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterContentSchemaGroup'] ?? '')} (mem ${String(it['protonMemoryUsedPct'] ?? 0)}% · blocked ${String(it['feedBlockedOpsPerMin'] ?? 0)}/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'foundationdb-ratekeeper-tlog-lag-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterHallStorageGroup'] ?? '')} (queue ${String(it['storageQueueLagMb'] ?? 0)}MB · mvcc ${String(it['worstMvccWindowAgeMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'apache-hudi-mor-compaction-rli-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogDatabaseHudiTable'] ?? '')} (pending ${String(it['pendingCompactionCommits'] ?? 0)} · rliLag ${String(it['rliMetadataLagCommits'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH78EnterpriseWidget(w, title);
}
