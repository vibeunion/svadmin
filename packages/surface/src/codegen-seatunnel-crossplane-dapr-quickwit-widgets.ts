/**
 * Horizon-89: Zero-<style> Svelte 5 codegen emitter for
 * SeatunnelZetaCheckpointSplitBackpressureCard, CrossplaneCompositionFunctionPipelineDriftCard,
 * DaprActorPlacementWorkflowOutboxCard, and QuickwitTantivySplitIndexerMergeCard.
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

export function renderSeatunnelCrossplaneDaprQuickwitWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'seatunnel-zeta-checkpoint-split-backpressure-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="seatunnel-zeta-checkpoint-split-backpressure-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pipelines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['jobClusterPipeline'] ?? ''))}</span><span>ckpt=${escapeSvelteText(String(it['checkpointDurationRatioPct'] ?? 0))}% · splits=${escapeSvelteText(String(it['pendingCdcSplits'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'crossplane-composition-function-pipeline-drift-card') {
    const compositions = Array.isArray(p['compositions']) ? p['compositions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="crossplane-composition-function-pipeline-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of compositions) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['xrCompositionRevision'] ?? ''))}</span><span>fnP99=${escapeSvelteText(String(it['functionPipelineP99Ms'] ?? 0))}ms · drift=${escapeSvelteText(String(it['pendingDriftManagedResources'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'dapr-actor-placement-workflow-outbox-card') {
    const runtimes = Array.isArray(p['runtimes']) ? p['runtimes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="dapr-actor-placement-workflow-outbox-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of runtimes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['appActorRuntimeNamespace'] ?? ''))}</span><span>drain=${escapeSvelteText(String(it['rebalanceDrainDurationSec'] ?? 0))}s · outbox=${escapeSvelteText(String(it['pendingOutboxEvents'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'quickwit-tantivy-split-indexer-merge-card') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="quickwit-tantivy-split-indexer-merge-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of indexes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['indexSourceQueuePartition'] ?? ''))}</span><span>splits=${escapeSvelteText(String(it['immatureSplitsCount'] ?? 0))} · walDisk=${escapeSvelteText(String(it['ingestDiskQueueUsagePct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
