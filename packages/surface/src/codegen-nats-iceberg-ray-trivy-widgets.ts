/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-53 Surface widgets.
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

export function renderNatsIcebergRayTrivyWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'nats-jetstream-consumer-lag-card') {
    const consumers = Array.isArray(p['consumers']) ? p['consumers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="nats-jetstream-consumer-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawC of consumers) {
      if (!rawC || typeof rawC !== 'object') continue;
      const c = rawC as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(c['streamConsumer'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ack ${String(c['ackPending'] ?? 0)}/${String(c['maxAckPending'] ?? 0)} · redeliv ${String(c['redeliveredCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'iceberg-compaction-health-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="iceberg-compaction-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawT of tables) {
      if (!rawT || typeof rawT !== 'object') continue;
      const tbl = rawT as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(tbl['tableName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`small ${String(tbl['smallFileRatioPct'] ?? 0)}% · deletes ${String(tbl['deleteFileCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'ray-cluster-actor-quota-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="ray-cluster-actor-quota-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawP of pools) {
      if (!rawP || typeof rawP !== 'object') continue;
      const pl = rawP as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['actorPool'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`plasma ${String(pl['plasmaFillPct'] ?? 0)}% · spill ${String(pl['spilledMbPerSec'] ?? 0)} MB/s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'trivy-image-vuln-gate-card') {
    const images = Array.isArray(p['images']) ? p['images'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="trivy-image-vuln-gate-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawImg of images) {
      if (!rawImg || typeof rawImg !== 'object') continue;
      const img = rawImg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(img['imageRef'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`crit ${String(img['criticalFixable'] ?? 0)} · kev ${String(img['kevMatchedCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
