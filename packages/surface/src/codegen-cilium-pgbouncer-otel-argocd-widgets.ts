/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-51 Surface widgets.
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

export function renderCiliumPgbouncerOtelArgocdWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'cilium-network-policy-drop-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cilium-network-policy-drop-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawP of policies) {
      if (!rawP || typeof rawP !== 'object') continue;
      const pol = rawP as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(pol['policyName'] ?? '')} [${String(pol['direction'] ?? 'egress')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`drop ${String(pol['droppedPps'] ?? 0)} pps · ${String(pol['posture'] ?? 'enforcing-zero-drop')}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'pgbouncer-transaction-pool-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="pgbouncer-transaction-pool-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPl of pools) {
      if (!rawPl || typeof rawPl !== 'object') continue;
      const pl = rawPl as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['databasePool'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`sv ${String(pl['svActive'] ?? 0)}/${String(pl['maxPoolSize'] ?? 100)} · wait ${String(pl['clWaiting'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'otel-collector-backpressure-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="otel-collector-backpressure-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPp of pipelines) {
      if (!rawPp || typeof rawPp !== 'object') continue;
      const pp = rawPp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pp['pipelineName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`queue ${String(pp['queueFillPct'] ?? 0)}% · refused ${String(pp['refusedSpansPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'argocd-gitops-drift-card') {
    const apps = Array.isArray(p['apps']) ? p['apps'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="argocd-gitops-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawAp of apps) {
      if (!rawAp || typeof rawAp !== 'object') continue;
      const ap = rawAp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(ap['appName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`drifted ${String(ap['driftedResources'] ?? 0)} [${String(ap['posture'] ?? 'synced-healthy')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
