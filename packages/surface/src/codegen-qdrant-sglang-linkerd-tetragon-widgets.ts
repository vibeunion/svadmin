/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-56 Surface widgets.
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

export function renderQdrantSglangLinkerdTetragonWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'qdrant-payload-index-drift-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="qdrant-payload-index-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of shards) {
      if (!rawS || typeof rawS !== 'object') continue;
      const sh = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(sh['collectionShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`scan ${String(sh['unindexedFilterScanMs'] ?? 0)}ms · tomb ${String(sh['tombstoneRatioPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'sglang-radix-cache-hit-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="sglang-radix-cache-hit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawP of pools) {
      if (!rawP || typeof rawP !== 'object') continue;
      const pl = rawP as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['workerPool'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`hit ${String(pl['hitRatioPct'] ?? 0)}% · wait ${String(pl['prefillWaitMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'linkerd-success-rate-budget-card') {
    const profiles = Array.isArray(p['profiles']) ? p['profiles'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="linkerd-success-rate-budget-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPr of profiles) {
      if (!rawPr || typeof rawPr !== 'object') continue;
      const pr = rawPr as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pr['serviceProfile'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`sr ${String(pr['successRatePct'] ?? 0)}% · retry ${String(pr['retryAmplificationPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'tetragon-kprobe-enforcement-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tetragon-kprobe-enforcement-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPol of policies) {
      if (!rawPol || typeof rawPol !== 'object') continue;
      const pol = rawPol as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pol['tracingPolicy'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`sigkill ${String(pol['sigkillBlocks'] ?? 0)} · unpinned ${String(pol['unpinnedExecCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
