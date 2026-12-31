/**
 * Horizon-89: 8-channel IM & plain-text fallback summarizers for
 * Apache SeaTunnel Zeta, CNCF Crossplane, CNCF Dapr, and Quickwit operational widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { summarizeH90EnterpriseWidget } from './openui-consumer-h90-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH89EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'seatunnel-zeta-checkpoint-split-backpressure-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const parts = pipelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['jobClusterPipeline'] ?? '')} (ckpt ${String(it['checkpointDurationRatioPct'] ?? 0)}% · splits ${String(it['pendingCdcSplits'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'crossplane-composition-function-pipeline-drift-card') {
    const compositions = Array.isArray(p['compositions']) ? p['compositions'] : [];
    const parts = compositions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['xrCompositionRevision'] ?? '')} (fnP99 ${String(it['functionPipelineP99Ms'] ?? 0)}ms · drift ${String(it['pendingDriftManagedResources'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'dapr-actor-placement-workflow-outbox-card') {
    const runtimes = Array.isArray(p['runtimes']) ? p['runtimes'] : [];
    const parts = runtimes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['appActorRuntimeNamespace'] ?? '')} (drain ${String(it['rebalanceDrainDurationSec'] ?? 0)}s · outbox ${String(it['pendingOutboxEvents'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'quickwit-tantivy-split-indexer-merge-card') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const parts = indexes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['indexSourceQueuePartition'] ?? '')} (splits ${String(it['immatureSplitsCount'] ?? 0)} · walDisk ${String(it['ingestDiskQueueUsagePct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH90EnterpriseWidget(w, title);
}
