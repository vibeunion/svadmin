/**
 * Horizon-87: Zero-<style> Svelte 5 codegen emitter for
 * CassandraSaiUcsTombstoneCard, KubevirtLiveMigrationDirtyRateNumaCard,
 * DruidMsqDartSegmentCacheCard, and QuestdbWalSequencerO3CommitCard.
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

export function renderCassandraKubevirtDruidQuestdbWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'cassandra-sai-ucs-tombstone-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cassandra-sai-ucs-tombstone-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['keyspaceTableRack'] ?? ''))}</span><span>sai=${escapeSvelteText(String(it['saiQueriedSstableIndexes'] ?? 0))} · tomb=${escapeSvelteText(String(it['maxTombstonesScannedPerQuery'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'kubevirt-live-migration-dirty-rate-numa-card') {
    const vmis = Array.isArray(p['vmis']) ? p['vmis'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kubevirt-live-migration-dirty-rate-numa-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of vmis) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['namespaceVmiNodePair'] ?? ''))}</span><span>dirty=${escapeSvelteText(String(it['memoryDirtyRateMiBps'] ?? 0))}MiB/s · bw=${escapeSvelteText(String(it['migrationThroughputMiBps'] ?? 0))}MiB/s</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'druid-msq-dart-segment-cache-card') {
    const datasources = Array.isArray(p['datasources']) ? p['datasources'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="druid-msq-dart-segment-cache-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of datasources) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['datasourceWorkerHistoricalGroup'] ?? ''))}</span><span>mergeBuf=${escapeSvelteText(String(it['dartMergeBufferUtilizationPct'] ?? 0))}% · handoff=${escapeSvelteText(String(it['segmentHandoffLagSec'] ?? 0))}s</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'questdb-wal-sequencer-o3-commit-card') {
    const walTables = Array.isArray(p['walTables']) ? p['walTables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="questdb-wal-sequencer-o3-commit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of walTables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['tablePartitionTierGroup'] ?? ''))}</span><span>walRows=${escapeSvelteText(String(it['uncommittedWalRows'] ?? 0))} · o3Splits=${escapeSvelteText(String(it['o3PartitionSplitsPerHour'] ?? 0))}/h</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
