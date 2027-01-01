/**
 * Horizon-90: 8-channel IM & plain-text fallback summarizers for
 * Apache Doris Decoupled Vault/FileCache, CNCF Strimzi KRaft Quorum,
 * OpenTelemetry eBPF OBI, and RisingWave Hummock L0 operational widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH90EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'doris-compute-vault-file-cache-card') {
    const vaultClusters = Array.isArray(p['vaultClusters']) ? p['vaultClusters'] : [];
    const parts = vaultClusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['computeGroupVaultName'] ?? '')} (cache ${String(it['cacheDiskUtilPct'] ?? 0)}% · fdb ${String(it['fdbMetaLatencyMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'strimzi-kraft-nodepool-quorum-card') {
    const nodepools = Array.isArray(p['nodepools']) ? p['nodepools'] : [];
    const parts = nodepools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterNodepoolRole'] ?? '')} (quorumLag ${String(it['quorumFetchLagMs'] ?? 0)}ms · underIsr ${String(it['underMinIsrPartitions'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'otel-ebpf-obi-capability-trace-card') {
    const collectors = Array.isArray(p['collectors']) ? p['collectors'] : [];
    const parts = collectors
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['nodeDaemonsetKernel'] ?? '')} (drop ${String(it['ringbufDropPct'] ?? 0)}% · routes ${String(it['activeRouteCardinality'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'risingwave-hummock-l0-compaction-stall-card') {
    const databases = Array.isArray(p['databases']) ? p['databases'] : [];
    const parts = databases
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['databaseCompactorGroup'] ?? '')} (L0 ${String(it['l0OverlappingSubLevels'] ?? 0)}/128 · barrier ${String(it['barrierLatencyMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return null;
}
