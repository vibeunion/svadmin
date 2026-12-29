/**
 * Horizon-77: Zero-<style> Svelte 5 codegen emitter for
 * TensorrtLlmInflightKvcacheBatchCard, VespaProtonHnswFeedBlockCard,
 * FoundationdbRatekeeperTlogLagCard, and ApacheHudiMorCompactionRliCard.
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

export function renderTrtllmVespaFoundationdbHudiWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'tensorrt-llm-inflight-kvcache-batch-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tensorrt-llm-inflight-kvcache-batch-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of engines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterEngineTpGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`kv ${String(it['kvCacheUsedPct'] ?? 0)}% · evict ${String(it['inflightEvictedReqsPerMin'] ?? 0)}/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'vespa-proton-hnsw-feed-block-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vespa-proton-hnsw-feed-block-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of clusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterContentSchemaGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`mem ${String(it['protonMemoryUsedPct'] ?? 0)}% · blocked ${String(it['feedBlockedOpsPerMin'] ?? 0)}/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'foundationdb-ratekeeper-tlog-lag-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="foundationdb-ratekeeper-tlog-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of clusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterHallStorageGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`queue ${String(it['storageQueueLagMb'] ?? 0)}MB · mvcc ${String(it['worstMvccWindowAgeMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'apache-hudi-mor-compaction-rli-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="apache-hudi-mor-compaction-rli-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['catalogDatabaseHudiTable'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`pending ${String(it['pendingCompactionCommits'] ?? 0)} · rliLag ${String(it['rliMetadataLagCommits'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
