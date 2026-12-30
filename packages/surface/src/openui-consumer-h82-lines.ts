/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-82+ enterprise Surface widgets.
 */

import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH83EnterpriseWidget } from './openui-consumer-h83-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH82EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'envoy-gateway-circuit-breaker-extproc-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const parts = routes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['gatewayRouteBackendTarget'] ?? '')} (overflow ${String(it['pendingOverflowRatePct'] ?? 0)}% · extProc ${String(it['extProcStreamP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'polaris-iceberg-vended-credential-commit-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogRealmNamespaceTable'] ?? '')} (lease ${String(it['stsRemainingLeaseRatioPct'] ?? 0)}% · 409 ${String(it['commitConflict409RatePct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'pyroscope-ebpf-profiler-overhead-symbol-card') {
    const profilers = Array.isArray(p['profilers']) ? p['profilers'] : [];
    const parts = profilers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['profilerNodePoolService'] ?? '')} (cpu ${String(it['agentCpuOverheadPct'] ?? 0)}% · drop ${String(it['ringbufOrShallowStackDropPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'apache-pinot-realtime-upsert-compaction-lag-card') {
    const partitions = Array.isArray(p['partitions']) ? p['partitions'] : [];
    const parts = partitions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['realtimeTablePartitionGroup'] ?? '')} (pkHeap ${String(it['upsertPkHeapUsagePct'] ?? 0)}% · delay ${String(it['realtimeIngestionDelayMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH83EnterpriseWidget(w, title);
}
