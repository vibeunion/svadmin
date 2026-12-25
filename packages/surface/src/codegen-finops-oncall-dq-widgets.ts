/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-41 Surface widgets:
 * `cost-allocation-matrix`, `incident-oncall-schedule-card`, `data-quality-rule-table`, `model-registry-card`.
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

export function renderFinopsOncallDqModelWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'cost-allocation-matrix') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const units = Array.isArray(p['allocations']) ? p['allocations'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cost-allocation-matrix"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawUnit of units) {
      if (!rawUnit || typeof rawUnit !== 'object') continue;
      const u = rawUnit as Record<string, unknown>;
      const total = Number(u['computeUsd'] ?? 0) + Number(u['aiTokensUsd'] ?? 0) + Number(u['storageUsd'] ?? 0);
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(u['businessUnit'] ?? '')} [${String(u['environment'] ?? '')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${cur}${total}/${cur}${String(u['budgetUsd'] ?? 0)} (tags ${String(u['taggedCoveragePercent'] ?? 0)}%)`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'incident-oncall-schedule-card') {
    const rotations = Array.isArray(p['rotations']) ? p['rotations'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="incident-oncall-schedule-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRot of rotations) {
      if (!rawRot || typeof rawRot !== 'object') continue;
      const r = rawRot as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(r['rotationName'] ?? '')} (@${String(r['primaryResponder'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(r['handoffRemainingHours'] ?? 0)}h [${String(r['coverageState'] ?? 'covered')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'data-quality-rule-table') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="data-quality-rule-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRule of rules) {
      if (!rawRule || typeof rawRule !== 'object') continue;
      const r = rawRule as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(r['datasetName'] ?? '')} · ${String(r['ruleName'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`fail ${String(r['failedRows'] ?? 0)}/${String(r['evaluatedRows'] ?? 0)} [${String(r['severity'] ?? 'blocking')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'model-registry-card') {
    const models = Array.isArray(p['models']) ? p['models'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="model-registry-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawModel of models) {
      if (!rawModel || typeof rawModel !== 'object') continue;
      const m = rawModel as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(m['modelName'] ?? '')} (${String(m['versionTag'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(m['trafficWeightPercent'] ?? 0)}% · eval ${String(m['evalPassPercent'] ?? 0)}% [${String(m['stage'] ?? 'champion')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
