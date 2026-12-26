/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-47 Surface widgets:
 * `mtls-spiffe-trust-card`, `graphql-query-complexity-card`,
 * `object-storage-lifecycle-card`, `tenant-noisy-neighbor-card`.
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

export function renderSpiffeGraphqlStorageNeighborWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'mtls-spiffe-trust-card') {
    const workloads = Array.isArray(p['workloads']) ? p['workloads'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="mtls-spiffe-trust-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawWl of workloads) {
      if (!rawWl || typeof rawWl !== 'object') continue;
      const w = rawWl as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(w['spiffeId'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`TTL ${String(w['svidTtlMinutes'] ?? 0)}m [${String(w['posture'] ?? 'verified-strict')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'graphql-query-complexity-card') {
    const operations = Array.isArray(p['operations']) ? p['operations'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="graphql-query-complexity-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawOp of operations) {
      if (!rawOp || typeof rawOp !== 'object') continue;
      const op = rawOp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(op['operationName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`depth ${String(op['queryDepth'] ?? 1)}/${String(op['maxAllowedDepth'] ?? 8)} · cost ${String(op['costPoints'] ?? 0)}/${String(op['costBudget'] ?? 1000)} [${String(op['posture'] ?? 'within-budget')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'object-storage-lifecycle-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const buckets = Array.isArray(p['buckets']) ? p['buckets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="object-storage-lifecycle-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawBkt of buckets) {
      if (!rawBkt || typeof rawBkt !== 'object') continue;
      const b = rawBkt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(b['bucketName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`cold ${String(b['coldEligibleTb'] ?? 0)}/${String(b['hotStorageTb'] ?? 0)}TB · save ${cur}${String(b['estimatedMonthlySavingsUsd'] ?? 0)} [${String(b['posture'] ?? 'optimized')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'tenant-noisy-neighbor-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tenant-noisy-neighbor-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawTen of tenants) {
      if (!rawTen || typeof rawTen !== 'object') continue;
      const t = rawTen as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(t['tenantKey'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`RPS ${String(t['burstRps'] ?? 0)}/${String(t['quotaRps'] ?? 1)} · CPU ${String(t['cpuSharePct'] ?? 0)}% [${String(t['posture'] ?? 'fair-share')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
