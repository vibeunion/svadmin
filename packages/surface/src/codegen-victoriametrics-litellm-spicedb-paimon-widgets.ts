/**
 * Horizon-74: Zero-<style> Svelte 5 codegen emitter for
 * VictoriametricsVmstorageChurnIndexdbCard, LitellmProxyRouterCooldownSpendCard,
 * SpicedbDispatchCacheQuantizationCard, and ApachePaimonChangelogCompactionCard.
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

export function renderVictoriametricsLitellmSpicedbPaimonWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'victoriametrics-vmstorage-churn-indexdb-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="victoriametrics-vmstorage-churn-indexdb-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of clusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterVmstorageTenantShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`churn ${String(it['dailySeriesChurnPct'] ?? 0)}% · indexMiss ${String(it['indexdbCacheMissPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'litellm-proxy-router-cooldown-spend-card') {
    const routers = Array.isArray(p['routers']) ? p['routers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="litellm-proxy-router-cooldown-spend-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of routers) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['routerModelGroupTenant'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`burn ${String(it['dailySpendBurnPct'] ?? 0)}% · cooled ${String(it['cooldownDeploymentsCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'spicedb-dispatch-cache-quantization-card') {
    const namespaces = Array.isArray(p['namespaces']) ? p['namespaces'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="spicedb-dispatch-cache-quantization-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of namespaces) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceRelationCaveatRoute'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`hit ${String(it['dispatchCacheHitPct'] ?? 0)}% · caveatP99 ${String(it['caveatEvalLatencyP99Ms'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'apache-paimon-changelog-compaction-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="apache-paimon-changelog-compaction-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['catalogDatabasePaimonTable'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`sortedRuns ${String(it['lsmSortedRunsCount'] ?? 0)} · lag ${String(it['changelogProducerLagSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
