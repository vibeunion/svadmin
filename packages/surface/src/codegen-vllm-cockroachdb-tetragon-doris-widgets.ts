/**
 * Horizon-75: Zero-<style> Svelte 5 codegen emitter for
 * VllmPagedattentionKvcachePreemptionCard, CockroachdbMultiregionSurvivalClosedtsCard,
 * TetragonRingbufSigkillRatelimitCard, and ApacheDorisBeCompactionMemtableCard.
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

export function renderVllmCockroachdbTetragonDorisWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'vllm-pagedattention-kvcache-preemption-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vllm-pagedattention-kvcache-preemption-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of engines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['engineModelReplicaGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`kv ${String(it['kvCacheUsagePct'] ?? 0)}% · hit ${String(it['prefixCacheHitPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cockroachdb-multiregion-survival-closedts-card') {
    const databases = Array.isArray(p['databases']) ? p['databases'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cockroachdb-multiregion-survival-closedts-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of databases) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['databaseSurvivalRegionTopology'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`closedTs ${String(it['closedTimestampLagMs'] ?? 0)}ms · nonDom ${String(it['nonDomiciledRangesCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'tetragon-ringbuf-sigkill-ratelimit-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tetragon-ringbuf-sigkill-ratelimit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of policies) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterNodeTracingPolicy'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lost ${String(it['ringbufLostEventsPerMin'] ?? 0)}/m · kill ${String(it['sigkillEnforcementsPerMin'] ?? 0)}/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'apache-doris-be-compaction-memtable-card') {
    const tablets = Array.isArray(p['tablets']) ? p['tablets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="apache-doris-be-compaction-memtable-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tablets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterDatabaseTabletGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`score ${String(it['maxTabletCompactionScore'] ?? 0)} · e235 ${String(it['tooManyVersionErrorsPerMin'] ?? 0)}/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
