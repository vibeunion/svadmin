/**
 * Horizon-82: Zero-<style> Svelte 5 codegen emitter for
 * EnvoyGatewayCircuitBreakerExtprocCard, PolarisIcebergVendedCredentialCommitCard,
 * PyroscopeEbpfProfilerOverheadSymbolCard, and ApachePinotRealtimeUpsertCompactionLagCard.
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

export function renderEnvoygwPolarisPyroscopePinotWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'envoy-gateway-circuit-breaker-extproc-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="envoy-gateway-circuit-breaker-extproc-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of routes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['gatewayRouteBackendTarget'] ?? ''))}</span><span>overflow=${escapeSvelteText(String(it['pendingOverflowRatePct'] ?? 0))}% · p99=${escapeSvelteText(String(it['extProcStreamP99Ms'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'polaris-iceberg-vended-credential-commit-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="polaris-iceberg-vended-credential-commit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['catalogRealmNamespaceTable'] ?? ''))}</span><span>lease=${escapeSvelteText(String(it['stsRemainingLeaseRatioPct'] ?? 0))}% · 409=${escapeSvelteText(String(it['commitConflict409RatePct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'pyroscope-ebpf-profiler-overhead-symbol-card') {
    const profilers = Array.isArray(p['profilers']) ? p['profilers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="pyroscope-ebpf-profiler-overhead-symbol-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of profilers) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['profilerNodePoolService'] ?? ''))}</span><span>cpu=${escapeSvelteText(String(it['agentCpuOverheadPct'] ?? 0))}% · drop=${escapeSvelteText(String(it['ringbufOrShallowStackDropPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'apache-pinot-realtime-upsert-compaction-lag-card') {
    const partitions = Array.isArray(p['partitions']) ? p['partitions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="apache-pinot-realtime-upsert-compaction-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of partitions) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 font-mono"><span>${escapeSvelteText(String(it['realtimeTablePartitionGroup'] ?? ''))}</span><span>pkHeap=${escapeSvelteText(String(it['upsertPkHeapUsagePct'] ?? 0))}% · delay=${escapeSvelteText(String(it['realtimeIngestionDelayMs'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
