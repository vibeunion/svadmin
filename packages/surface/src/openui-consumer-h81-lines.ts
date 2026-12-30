/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-81+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH82EnterpriseWidget } from './openui-consumer-h82-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH81EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'k8s-dra-device-class-claim-allocation-card') {
    const slices = Array.isArray(p['slices']) ? p['slices'] : [];
    const parts = slices
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['deviceClassResourceSlicePool'] ?? '')} (alloc ${String(it['allocatedDevicesRatioPct'] ?? 0)}% · pending ${String(it['pendingClaimsCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'nvidia-dynamo-disaggregated-kv-transfer-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const parts = routes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['dynamoGraphPrefillDecodeRoute'] ?? '')} (overlap ${String(it['prefixOverlapHitRatePct'] ?? 0)}% · nixl ${String(it['nixlTransferThroughputGbps'] ?? 0)}Gbps)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'argo-rollouts-canary-analysis-run-health-card') {
    const runs = Array.isArray(p['analysisRuns']) ? p['analysisRuns'] : [];
    const parts = runs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['rolloutNamespaceCanaryTarget'] ?? '')} (weight ${String(it['canaryTrafficWeightPct'] ?? 0)}% · streak ${String(it['consecutiveSuccessCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'clickhouse-keeper-raft-quorum-snapshot-card') {
    const ensembles = Array.isArray(p['ensembles']) ? p['ensembles'] : [];
    const parts = ensembles
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['keeperEnsembleShardCluster'] ?? '')} (queued ${String(it['outstandingRequestsCount'] ?? 0)} · lag ${String(it['raftLogReplicationLagEntries'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH82EnterpriseWidget(w, title);
}
