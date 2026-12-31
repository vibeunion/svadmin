/**
 * Horizon-86: Zero-<style> Svelte 5 codegen emitter for
 * KvrocksRocksdbCompactionWalLagCard, VolcanoGangQueueHypernodeTopologyCard,
 * AmoroSelfOptimizingEvaluatorLagCard, and GreptimedbMito2RegionPuffinIndexCard.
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

export function renderKvrocksVolcanoAmoroGreptimedbWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'kvrocks-rocksdb-compaction-wal-lag-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kvrocks-rocksdb-compaction-wal-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of shards) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['shardNodeSlotRange'] ?? ''))}</span><span>L0=${escapeSvelteText(String(it['level0SstFileCount'] ?? 0))} · wal=${escapeSvelteText(String(it['walSequenceLagPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'volcano-gang-queue-hypernode-topology-card') {
    const podGroups = Array.isArray(p['podGroups']) ? p['podGroups'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="volcano-gang-queue-hypernode-topology-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of podGroups) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['queuePodGroupHyperNode'] ?? ''))}</span><span>wait=${escapeSvelteText(String(it['inqueueWaitSeconds'] ?? 0))}s · spill=${escapeSvelteText(String(it['crossSpineTierSpillPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'amoro-self-optimizing-evaluator-lag-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="amoro-self-optimizing-evaluator-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['optimizerGroupCatalogTable'] ?? ''))}</span><span>small=${escapeSvelteText(String(it['smallFragmentFileCount'] ?? 0))} · del=${escapeSvelteText(String(it['danglingDeleteRatioPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'greptimedb-mito2-region-puffin-index-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="greptimedb-mito2-region-puffin-index-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of regions) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['datanodeTableRegionGroup'] ?? ''))}</span><span>buf=${escapeSvelteText(String(it['writeBufferUsagePct'] ?? 0))}% · puffinMiss=${escapeSvelteText(String(it['puffinIndexCacheMissPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
