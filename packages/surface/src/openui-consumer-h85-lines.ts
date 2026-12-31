/**
 * Horizon-85: 8-channel IM & plain-text fallback summarizers for
 * Gravitino, Karmada, OpenSearch, and SeaweedFS operational widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH86EnterpriseWidget } from './openui-consumer-h86-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH85EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'gravitino-metalake-fileset-credential-vending-card') {
    const metalakes = Array.isArray(p['metalakes']) ? p['metalakes'] : [];
    const parts = metalakes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['metalakeCatalogFileset'] ?? '')} (ttl ${String(it['vendedCredentialTtlSec'] ?? 0)}s · miss ${String(it['gvfsFuseMetaCacheMissPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'karmada-multicluster-propagation-failover-card') {
    const propagations = Array.isArray(p['propagations']) ? p['propagations'] : [];
    const parts = propagations
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['propagationMemberClusterWorkload'] ?? '')} (lag ${String(it['workSyncLagSeconds'] ?? 0)}s · evict ${String(it['pendingFailoverEvictionCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'opensearch-ondisk-vector-remote-store-card') {
    const indices = Array.isArray(p['indices']) ? p['indices'] : [];
    const parts = indices
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['indexShardCompressionGroup'] ?? '')} (knn ${String(it['knnOffHeapMemoryPct'] ?? 0)}% · recall ${String(it['rescoreRecallAt10Pct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'seaweedfs-erasure-volume-filer-meta-card') {
    const volumes = Array.isArray(p['volumes']) ? p['volumes'] : [];
    const parts = volumes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['rackCollectionVolumeGroup'] ?? '')} (gc ${String(it['volumeGarbageRatioPct'] ?? 0)}% · p99 ${String(it['filerMetaP99LatencyMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH86EnterpriseWidget(w, title);
}
