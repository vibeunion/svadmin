/**
 * Horizon-85: Zero-<style> Svelte 5 codegen emitter for
 * GravitinoMetalakeFilesetCredentialVendingCard, KarmadaMulticlusterPropagationFailoverCard,
 * OpensearchOndiskVectorRemoteStoreCard, and SeaweedfsErasureVolumeFilerMetaCard.
 */

import type { SurfaceWidget } from './types.js';

function escapeSvelteText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderGravitinoKarmadaOpensearchSeaweedfsWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'gravitino-metalake-fileset-credential-vending-card') {
    const metalakes = Array.isArray(p['metalakes']) ? p['metalakes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="gravitino-metalake-fileset-credential-vending-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of metalakes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['metalakeCatalogFileset'] ?? ''))}</span><span>ttl=${escapeSvelteText(String(it['vendedCredentialTtlSec'] ?? 0))}s · miss=${escapeSvelteText(String(it['gvfsFuseMetaCacheMissPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'karmada-multicluster-propagation-failover-card') {
    const propagations = Array.isArray(p['propagations']) ? p['propagations'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="karmada-multicluster-propagation-failover-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of propagations) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['propagationMemberClusterWorkload'] ?? ''))}</span><span>lag=${escapeSvelteText(String(it['workSyncLagSeconds'] ?? 0))}s · evict=${escapeSvelteText(String(it['pendingFailoverEvictionCount'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'opensearch-ondisk-vector-remote-store-card') {
    const indices = Array.isArray(p['indices']) ? p['indices'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="opensearch-ondisk-vector-remote-store-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of indices) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['indexShardCompressionGroup'] ?? ''))}</span><span>knn=${escapeSvelteText(String(it['knnOffHeapMemoryPct'] ?? 0))}% · recall=${escapeSvelteText(String(it['rescoreRecallAt10Pct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'seaweedfs-erasure-volume-filer-meta-card') {
    const volumes = Array.isArray(p['volumes']) ? p['volumes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="seaweedfs-erasure-volume-filer-meta-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of volumes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['rackCollectionVolumeGroup'] ?? ''))}</span><span>gc=${escapeSvelteText(String(it['volumeGarbageRatioPct'] ?? 0))}% · p99=${escapeSvelteText(String(it['filerMetaP99LatencyMs'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
