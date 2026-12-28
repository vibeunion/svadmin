/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-65 Surface widgets.
 */

import type { SurfaceSpec } from './types.js';

function escapeSvelteText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

type SurfaceWidgetNode = SurfaceSpec['widgets'][number];

export function renderArgoCdVitessLinkerdRayWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'argocd-application-sync-drift-card') {
    const apps = Array.isArray(p['applications']) ? p['applications'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="argocd-application-sync-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of apps) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['appTargetRevision'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`drift ${String(it['outOfSyncResources'] ?? 0)} · hooks ${String(it['failedSyncHooks'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'vitess-shard-tablet-replication-card') {
    const tablets = Array.isArray(p['tablets']) ? p['tablets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vitess-shard-tablet-replication-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tablets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['keyspaceShardTablet'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(it['replicationLagSec'] ?? 0)}s · prsFail ${String(it['reparentFailures'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'linkerd-service-profile-budget-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="linkerd-service-profile-budget-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of routes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['routeServiceProfile'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`budget ${String(it['retryBudgetUsedPct'] ?? 0)}% · p99 ${String(it['routeLatencyP99Ms'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'ray-cluster-autoscaler-spill-card') {
    const groups = Array.isArray(p['workerGroups']) ? p['workerGroups'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="ray-cluster-autoscaler-spill-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of groups) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterWorkerGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`spill ${String(it['plasmaSpillGib'] ?? 0)}GiB · oom ${String(it['workerOomKills'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
