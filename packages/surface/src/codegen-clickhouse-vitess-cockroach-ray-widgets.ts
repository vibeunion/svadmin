/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-61 Surface widgets.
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

export function renderClickhouseVitessCockroachRayWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'clickhouse-merge-parts-backlog-card') {
    const partitions = Array.isArray(p['partitions']) ? p['partitions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="clickhouse-merge-parts-backlog-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPt of partitions) {
      if (!rawPt || typeof rawPt !== 'object') continue;
      const pt = rawPt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pt['tablePartition'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`parts ${String(pt['activeParts'] ?? 0)} · mut ${String(pt['pendingMutations'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'vitess-vreplication-lag-card') {
    const workflows = Array.isArray(p['workflows']) ? p['workflows'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vitess-vreplication-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawWf of workflows) {
      if (!rawWf || typeof rawWf !== 'object') continue;
      const wf = rawWf as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(wf['workflowShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(wf['lagSec'] ?? 0)}s · vdiff ${String(wf['vdiffMismatches'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cockroachdb-range-lease-skew-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cockroachdb-range-lease-skew-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawSt of stores) {
      if (!rawSt || typeof rawSt !== 'object') continue;
      const st = rawSt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(st['localityStore'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`skew ${String(st['leaseSkewPct'] ?? 0)}% · underRep ${String(st['underReplicatedRanges'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'ray-cluster-autoscaler-pending-card') {
    const workerGroups = Array.isArray(p['workerGroups']) ? p['workerGroups'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="ray-cluster-autoscaler-pending-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawWg of workerGroups) {
      if (!rawWg || typeof rawWg !== 'object') continue;
      const wg = rawWg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(wg['workerGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`bundles ${String(wg['pendingBundles'] ?? 0)} · spill ${String(wg['objectStoreSpillPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
