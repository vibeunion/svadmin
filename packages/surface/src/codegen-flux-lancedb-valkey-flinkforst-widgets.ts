/**
 * Horizon-84: Zero-<style> Svelte 5 codegen emitter for
 * FluxOciCosignDriftRemediationCard, LancedbV2FragmentCompactionRetentionCard,
 * ValkeyEvictionDefragReplbufferAclCard, and FlinkForstDisaggregatedWatermarkIdlenessCard.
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

export function renderFluxLancedbValkeyFlinkforstWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'flux-oci-cosign-drift-remediation-card') {
    const reconcilers = Array.isArray(p['reconcilers']) ? p['reconcilers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="flux-oci-cosign-drift-remediation-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of reconcilers) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['clusterNamespaceWorkload'] ?? ''))}</span><span>lag=${escapeSvelteText(String(it['reconcileLagSeconds'] ?? 0))}s · drift=${escapeSvelteText(String(it['driftedResourceCount'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'lancedb-v2-fragment-compaction-retention-card') {
    const datasets = Array.isArray(p['datasets']) ? p['datasets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="lancedb-v2-fragment-compaction-retention-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of datasets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['tableUriPartitionShard'] ?? ''))}</span><span>frags=${escapeSvelteText(String(it['uncompactedSmallFragmentCount'] ?? 0))} · tomb=${escapeSvelteText(String(it['deletionTombstoneRatioPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'valkey-eviction-defrag-replbuffer-acl-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="valkey-eviction-defrag-replbuffer-acl-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of shards) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['shardPrimaryReplicaPair'] ?? ''))}</span><span>mem=${escapeSvelteText(String(it['usedMemoryRatioPct'] ?? 0))}% · repl=${escapeSvelteText(String(it['replicaBufferUtilizationPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'flink-forst-disaggregated-watermark-idleness-card') {
    const operators = Array.isArray(p['operators']) ? p['operators'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="flink-forst-disaggregated-watermark-idleness-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of operators) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['jobOperatorSubtaskGroup'] ?? ''))}</span><span>hit=${escapeSvelteText(String(it['forstBlockCacheHitRatePct'] ?? 0))}% · idle=${escapeSvelteText(String(it['idlePartitionFrozenWatermarkSec'] ?? 0))}s</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
