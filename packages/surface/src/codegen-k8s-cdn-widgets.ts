/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-37 Surface widgets:
 * `k8s-workload-card`, `cdn-cache-analytics-card`, `data-lineage-card`, `row-level-policy-table`.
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

export function renderK8sCdnLineageRlsWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'k8s-workload-card') {
    const workloads = Array.isArray(p['workloads']) ? p['workloads'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="k8s-workload-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawWk of workloads) {
      if (!rawWk || typeof rawWk !== 'object') continue;
      const wk = rawWk as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(wk['name'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(wk['readyReplicas'] ?? 0)}/${String(wk['desiredReplicas'] ?? 0)} · ${String(wk['status'] ?? 'running')}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cdn-cache-analytics-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cdn-cache-analytics-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawReg of regions) {
      if (!rawReg || typeof rawReg !== 'object') continue;
      const reg = rawReg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-medium">${escapeSvelteText(String(reg['popRegion'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`hit ${String(reg['hitRatioPercent'] ?? 0)}% · P95 ${String(reg['p95LatencyMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'data-lineage-card') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="data-lineage-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawNode of nodes) {
      if (!rawNode || typeof rawNode !== 'object') continue;
      const node = rawNode as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(node['assetName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(node['freshnessLagMinutes'] ?? 0)}m / SLA ${String(node['slaMinutes'] ?? 0)}m (${String(node['status'] ?? 'fresh')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'row-level-policy-table') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="row-level-policy-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPol of policies) {
      if (!rawPol || typeof rawPol !== 'object') continue;
      const pol = rawPol as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(pol['tableName'] ?? '')} · ${String(pol['policyName'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(pol['mode'] ?? 'RESTRICTIVE')} (${String(pol['status'] ?? 'enforced')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
