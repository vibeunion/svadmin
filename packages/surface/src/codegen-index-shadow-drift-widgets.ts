/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-42 Surface widgets:
 * `database-index-health-table`, `shadow-traffic-diff-card`, `prompt-drift-monitor-card`, `disaster-recovery-drill-card`.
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

export function renderIndexShadowDriftDrWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'database-index-health-table') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="database-index-health-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawIdx of indexes) {
      if (!rawIdx || typeof rawIdx !== 'object') continue;
      const idx = rawIdx as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(idx['indexName'] ?? '')} [${String(idx['indexType'] ?? 'btree')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(idx['sizeMb'] ?? 0)}MB · bloat ${String(idx['bloatPercent'] ?? 0)}% [${String(idx['recommendedAction'] ?? 'keep')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'shadow-traffic-diff-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="shadow-traffic-diff-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRoute of routes) {
      if (!rawRoute || typeof rawRoute !== 'object') continue;
      const r = rawRoute as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(r['routePattern'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`diff ${String(r['mismatchPercent'] ?? 0)}% · ${String(r['parityVerdict'] ?? 'matched')}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'prompt-drift-monitor-card') {
    const monitors = Array.isArray(p['monitors']) ? p['monitors'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="prompt-drift-monitor-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawMon of monitors) {
      if (!rawMon || typeof rawMon !== 'object') continue;
      const m = rawMon as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(m['templateName'] ?? '')} (${String(m['channel'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`PSI ${String(m['psiScore'] ?? 0)} [${String(m['driftStatus'] ?? 'stable')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'disaster-recovery-drill-card') {
    const drills = Array.isArray(p['drills']) ? p['drills'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="disaster-recovery-drill-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawDrill of drills) {
      if (!rawDrill || typeof rawDrill !== 'object') continue;
      const d = rawDrill as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(d['serviceName'] ?? '')} (${String(d['failoverPair'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`RTO ${String(d['measuredRtoMinutes'] ?? 0)}/${String(d['targetRtoMinutes'] ?? 0)}m [${String(d['drillStatus'] ?? 'verified')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
