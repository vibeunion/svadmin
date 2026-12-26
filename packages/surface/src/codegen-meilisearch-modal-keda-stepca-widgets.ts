/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-59 Surface widgets.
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

export function renderMeilisearchModalKedaStepcaWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'meilisearch-indexer-task-lag-card') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="meilisearch-indexer-task-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawI of indexes) {
      if (!rawI || typeof rawI !== 'object') continue;
      const idx = rawI as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(idx['indexUid'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`tasks ${String(idx['enqueuedTasks'] ?? 0)} · age ${String(idx['oldestTaskAgeSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'modal-container-cold-start-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="modal-container-cold-start-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawP of pools) {
      if (!rawP || typeof rawP !== 'object') continue;
      const pl = rawP as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['functionPool'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`cold ${String(pl['p95ColdStartMs'] ?? 0)}ms · warm ${String(pl['warmBufferContainers'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'keda-scaled-object-lag-card') {
    const scalers = Array.isArray(p['scalers']) ? p['scalers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="keda-scaled-object-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of scalers) {
      if (!rawS || typeof rawS !== 'object') continue;
      const sc = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(sc['scaledObjectName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(sc['triggerLagMetric'] ?? 0)} · ${String(sc['activeReplicas'] ?? 0)}/${String(sc['maxReplicaCount'] ?? 1)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'stepca-acme-renewal-drift-card') {
    const provisioners = Array.isArray(p['provisioners'])
      ? p['provisioners']
      : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="stepca-acme-renewal-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPv of provisioners) {
      if (!rawPv || typeof rawPv !== 'object') continue;
      const pv = rawPv as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pv['provisionerName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`rem ${String(pv['minCertRemainingHours'] ?? 0)}h · fail ${String(pv['failedAcmeOrders1h'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
