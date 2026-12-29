/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-78+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH79EnterpriseWidget } from './openui-consumer-h79-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH78EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'kserve-inference-graph-canary-gpu-card') {
    const services = Array.isArray(p['services']) ? p['services'] : [];
    const parts = services
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceIsvcCanaryRoute'] ?? '')} (canary ${String(it['canaryTrafficWeightPct'] ?? 0)}% · gpuQ ${String(it['gpuKvQueueSaturationPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'risingwave-streaming-barrier-state-lag-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const parts = pipelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterMvFragmentGroup'] ?? '')} (barrier ${String(it['barrierIntervalLagMs'] ?? 0)}ms · l0 ${String(it['hummockL0SublevelCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'neon-pageserver-wal-safekeeper-lag-card') {
    const timelines = Array.isArray(p['timelines']) ? p['timelines'] : [];
    const parts = timelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['projectBranchTimelineShard'] ?? '')} (walLag ${String(it['safekeeperWalReplayLagMb'] ?? 0)}MB · p99 ${String(it['getpageP99LatencyMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'juicefs-metadata-tikv-block-cache-card') {
    const volumes = Array.isArray(p['volumes']) ? p['volumes'] : [];
    const parts = volumes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['volumeMetaEngineMountGroup'] ?? '')} (metaP99 ${String(it['metaTxnP99LatencyMs'] ?? 0)}ms · hit ${String(it['blockCacheHitPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH79EnterpriseWidget(w, title);
}
