/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-62 Surface widgets.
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

export function renderTikvPulsarDragonflySlurmWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'tikv-region-split-hotspot-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tikv-region-split-hotspot-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawR of regions) {
      if (!rawR || typeof rawR !== 'object') continue;
      const r = rawR as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(r['storeRegionRange'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(r['hotPeerQps'] ?? 0)}qps · apply ${String(r['raftApplyLagMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'pulsar-topic-backlog-quota-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="pulsar-topic-backlog-quota-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawT of topics) {
      if (!rawT || typeof rawT !== 'object') continue;
      const t = rawT as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(t['topicSubscription'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`quota ${String(t['backlogQuotaUsedPct'] ?? 0)}% · unacked ${String(t['oldestUnackedSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'dragonfly-memory-tiering-drift-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="dragonfly-memory-tiering-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of shards) {
      if (!rawS || typeof rawS !== 'object') continue;
      const s = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(s['shardThread'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ram ${String(s['ramUsedPct'] ?? 0)}% · ssd ${String(s['ssdTierReadP99Ms'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'slurm-gpu-partition-preemption-card') {
    const partitions = Array.isArray(p['partitions']) ? p['partitions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="slurm-gpu-partition-preemption-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPt of partitions) {
      if (!rawPt || typeof rawPt !== 'object') continue;
      const pt = rawPt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pt['partitionQos'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`queued ${String(pt['queuedGpuCount'] ?? 0)} · drain ${String(pt['drainedNodes'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
