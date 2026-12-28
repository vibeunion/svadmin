/**
 * Horizon-72: Zero-<style> Svelte 5 codegen emitter for TikvRaftstoreCoprocessorSplitCard,
 * TemporalHistoryShardStickyCard, OpenbaoKmsAutounsealLeaseCard, and
 * DuckdbMotherduckSpillMemoryCard.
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

export function renderTikvTemporalOpenbaoDuckdbWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'tikv-raftstore-coprocessor-split-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tikv-raftstore-coprocessor-split-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of stores) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterStoreKeyspace'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`compact ${String(it['pendingCompactionGib'] ?? 0)}GiB · copP99 ${String(it['coprocessorReadP99Ms'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'temporal-history-shard-sticky-card') {
    const namespaces = Array.isArray(p['namespaces']) ? p['namespaces'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="temporal-history-shard-sticky-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of namespaces) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceTaskQueueShardPool'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`events ${String(it['maxEventHistoryLen'] ?? 0)} · lock ${String(it['shardLockContentionPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'openbao-kms-autounseal-lease-card') {
    const realms = Array.isArray(p['realms']) ? p['realms'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="openbao-kms-autounseal-lease-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of realms) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterMountTransitRealm'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`kekAge ${String(it['kekRotationAgeDays'] ?? 0)}d · auditDrop ${String(it['auditSinkDropsCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'duckdb-motherduck-spill-memory-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="duckdb-motherduck-spill-memory-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of engines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['ducklingCatalogDatabaseAttach'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`buf ${String(it['bufferPoolUsedPct'] ?? 0)}% · spill ${String(it['tempSpillGib'] ?? 0)}GiB`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
