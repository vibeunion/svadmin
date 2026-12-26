/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-58 Surface widgets.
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

export function renderTypesenseBentoArgoVaultWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'typesense-shard-memory-drift-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="typesense-shard-memory-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of shards) {
      if (!rawS || typeof rawS !== 'object') continue;
      const sh = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(sh['collectionShard'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ram ${String(sh['ramUsedPct'] ?? 0)}% · queue ${String(sh['queuedWriteBatches'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'bentoml-adaptive-batch-latency-card') {
    const runners = Array.isArray(p['runners']) ? p['runners'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="bentoml-adaptive-batch-latency-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawR of runners) {
      if (!rawR || typeof rawR !== 'object') continue;
      const rn = rawR as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(rn['runnerService'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`wait ${String(rn['p99BatchWaitMs'] ?? 0)}ms · batch ${String(rn['effectiveBatchSize'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'argo-rollouts-canary-analysis-card') {
    const rollouts = Array.isArray(p['rollouts']) ? p['rollouts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="argo-rollouts-canary-analysis-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRo of rollouts) {
      if (!rawRo || typeof rawRo !== 'object') continue;
      const ro = rawRo as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(ro['rolloutName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`weight ${String(ro['canaryWeightPct'] ?? 0)}% · failed ${String(ro['failedAnalysisRuns'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'vault-lease-renewal-drift-card') {
    const mounts = Array.isArray(p['mounts']) ? p['mounts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vault-lease-renewal-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawM of mounts) {
      if (!rawM || typeof rawM !== 'object') continue;
      const mt = rawM as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(mt['secretEngineMount'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ttl ${String(mt['remainingTtlSec'] ?? 0)}s · rev ${String(mt['pendingRevocations'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
