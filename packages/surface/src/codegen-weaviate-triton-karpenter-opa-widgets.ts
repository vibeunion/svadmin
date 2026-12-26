/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-57 Surface widgets.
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

export function renderWeaviateTritonKarpenterOpaWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'weaviate-shard-replication-lag-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="weaviate-shard-replication-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of shards) {
      if (!rawS || typeof rawS !== 'object') continue;
      const sh = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(sh['tenantShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(sh['replicationLagMs'] ?? 0)}ms · async ${String(sh['pendingAsyncObjects'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'triton-dynamic-batch-queue-card') {
    const instances = Array.isArray(p['instances']) ? p['instances'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="triton-dynamic-batch-queue-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawI of instances) {
      if (!rawI || typeof rawI !== 'object') continue;
      const inst = rawI as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(inst['modelInstance'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`q99 ${String(inst['p99QueueDelayMs'] ?? 0)}ms · fill ${String(inst['avgBatchFillPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'karpenter-consolidation-drift-card') {
    const pools = Array.isArray(p['nodePools']) ? p['nodePools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="karpenter-consolidation-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawNp of pools) {
      if (!rawNp || typeof rawNp !== 'object') continue;
      const np = rawNp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(np['nodePoolName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`drift ${String(np['driftedNodeCount'] ?? 0)} · pdb ${String(np['pdbBlockedEvictions'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'opa-bundle-decision-latency-card') {
    const bundles = Array.isArray(p['bundles']) ? p['bundles'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="opa-bundle-decision-latency-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawB of bundles) {
      if (!rawB || typeof rawB !== 'object') continue;
      const bd = rawB as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(bd['bundleRealm'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`p99 ${String(bd['p99EvalMs'] ?? 0)}ms · age ${String(bd['bundleAgeSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
