/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-60 Surface widgets.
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

export function renderDaprLancedbRedpandaCorednsWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'dapr-actor-placement-skew-card') {
    const actors = Array.isArray(p['actors']) ? p['actors'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="dapr-actor-placement-skew-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawA of actors) {
      if (!rawA || typeof rawA !== 'object') continue;
      const a = rawA as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(a['actorType'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`skew ${String(a['vnodeSkewPct'] ?? 0)}% · q ${String(a['turnQueueDepth'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'lancedb-ivf-pq-recall-drift-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="lancedb-ivf-pq-recall-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawT of tables) {
      if (!rawT || typeof rawT !== 'object') continue;
      const t = rawT as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(t['datasetTable'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`recall ${String(t['recallAt10Pct'] ?? 0)}% · frags ${String(t['unindexedFragments'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'redpanda-rack-partition-skew-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="redpanda-rack-partition-skew-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawTp of topics) {
      if (!rawTp || typeof rawTp !== 'object') continue;
      const tp = rawTp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(tp['clusterTopic'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`skew ${String(tp['leaderSkewPct'] ?? 0)}% · rack ${String(tp['rackViolations'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'coredns-upstream-servfail-card') {
    const zones = Array.isArray(p['zones']) ? p['zones'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="coredns-upstream-servfail-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawZ of zones) {
      if (!rawZ || typeof rawZ !== 'object') continue;
      const z = rawZ as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(z['zoneForwarder'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`servfail ${String(z['servfailRatePct'] ?? 0)}% · hit ${String(z['cacheHitPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
