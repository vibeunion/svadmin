/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-55 Surface widgets.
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

export function renderMilvusFlinkLitellmFalcoWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'milvus-hnsw-segment-health-card') {
    const collections = Array.isArray(p['collections']) ? p['collections'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="milvus-hnsw-segment-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawC of collections) {
      if (!rawC || typeof rawC !== 'object') continue;
      const col = rawC as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(col['collectionName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`unindexed ${String(col['unindexedSegments'] ?? 0)} · recall ${String(col['recallAt10Pct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'flink-checkpoint-backpressure-card') {
    const operators = Array.isArray(p['operators']) ? p['operators'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="flink-checkpoint-backpressure-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawO of operators) {
      if (!rawO || typeof rawO !== 'object') continue;
      const op = rawO as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(op['operatorJob'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`bp ${String(op['backpressurePct'] ?? 0)}% · align ${String(op['checkpointAlignMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'litellm-router-tpm-quota-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="litellm-router-tpm-quota-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawR of routes) {
      if (!rawR || typeof rawR !== 'object') continue;
      const rt = rawR as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(rt['routeGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`tpm ${String(rt['tpmUtilizationPct'] ?? 0)}% · 429s ${String(rt['rateLimit429Count'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'falco-runtime-syscall-drift-card') {
    const workloads = Array.isArray(p['workloads']) ? p['workloads'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="falco-runtime-syscall-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawW of workloads) {
      if (!rawW || typeof rawW !== 'object') continue;
      const wk = rawW as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(wk['workloadPod'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`crit ${String(wk['criticalAlerts'] ?? 0)} · ringdrop ${String(wk['ringdropPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
