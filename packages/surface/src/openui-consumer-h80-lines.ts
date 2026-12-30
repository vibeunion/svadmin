/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-80+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH81EnterpriseWidget } from './openui-consumer-h81-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH80EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'gateway-inferencepool-epp-kv-routing-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['poolObjectiveModelRoute'] ?? '')} (kv ${String(it['avgKvCacheUtilizationPct'] ?? 0)}% · prefixHit ${String(it['prefixIndexerHitRatioPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'kuberay-serve-gcs-autoscaling-health-card') {
    const deployments = Array.isArray(p['deployments']) ? p['deployments'] : [];
    const parts = deployments
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['rayServiceDeploymentCluster'] ?? '')} (queued ${String(it['queuedQueriesCount'] ?? 0)} · gcsMem ${String(it['gcsRedisMemoryUsedPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'temporal-sticky-cache-nexus-backlog-card') {
    const taskQueues = Array.isArray(p['taskQueues']) ? p['taskQueues'] : [];
    const parts = taskQueues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceTaskQueueNexusEndpoint'] ?? '')} (sticky ${String(it['stickyCacheSize'] ?? 0)} · lockP99 ${String(it['workflowLockUserLatencyP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'iceberg-v3-deletion-vector-manifest-health-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogNamespaceTableSpec'] ?? '')} (manifests ${String(it['activeManifestCount'] ?? 0)} · orphanWindow ${String(it['orphanRetentionDays'] ?? 0)}d)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH81EnterpriseWidget(w, title);
}
