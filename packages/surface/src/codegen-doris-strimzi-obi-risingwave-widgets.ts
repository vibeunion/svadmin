/**
 * Horizon-90: Zero-<style> Svelte 5 codegen emitter for
 * DorisComputeVaultFileCacheCard, StrimziKraftNodepoolQuorumCard,
 * OtelEbpfObiCapabilityTraceCard, and RisingwaveHummockL0CompactionStallCard.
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

export function renderDorisStrimziObiRisingwaveWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'doris-compute-vault-file-cache-card') {
    const vaultClusters = Array.isArray(p['vaultClusters']) ? p['vaultClusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="doris-compute-vault-file-cache-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of vaultClusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['computeGroupVaultName'] ?? ''))}</span><span>cache=${escapeSvelteText(String(it['cacheDiskUtilPct'] ?? 0))}% · fdb=${escapeSvelteText(String(it['fdbMetaLatencyMs'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'strimzi-kraft-nodepool-quorum-card') {
    const nodepools = Array.isArray(p['nodepools']) ? p['nodepools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="strimzi-kraft-nodepool-quorum-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of nodepools) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['clusterNodepoolRole'] ?? ''))}</span><span>quorumLag=${escapeSvelteText(String(it['quorumFetchLagMs'] ?? 0))}ms · underIsr=${escapeSvelteText(String(it['underMinIsrPartitions'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'otel-ebpf-obi-capability-trace-card') {
    const collectors = Array.isArray(p['collectors']) ? p['collectors'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="otel-ebpf-obi-capability-trace-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of collectors) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['nodeDaemonsetKernel'] ?? ''))}</span><span>drop=${escapeSvelteText(String(it['ringbufDropPct'] ?? 0))}% · routes=${escapeSvelteText(String(it['activeRouteCardinality'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'risingwave-hummock-l0-compaction-stall-card') {
    const databases = Array.isArray(p['databases']) ? p['databases'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="risingwave-hummock-l0-compaction-stall-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of databases) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['databaseCompactorGroup'] ?? ''))}</span><span>l0=${escapeSvelteText(String(it['l0OverlappingSubLevels'] ?? 0))}/128 · barrier=${escapeSvelteText(String(it['barrierLatencyMs'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
