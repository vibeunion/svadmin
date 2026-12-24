import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderOpsCohortTopologyWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'filter-chip-bar') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'filters';
    const clearVal = typeof p['clearValue'] === 'string' ? p['clearValue'] : '';
    const chips = Array.isArray(p['chips']) ? p['chips'] : [];
    const lines = [
      `${innerIndent}  <div data-surface-widget="filter-chip-bar" class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-xs"><span class="font-semibold">${esc(title)}</span><div class="flex flex-wrap gap-1.5">`,
    ];
    for (const rawChip of chips) {
      if (!rawChip || typeof rawChip !== 'object') continue;
      const ch = rawChip as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <span class="rounded-[2px] bg-primary/12 px-2 py-0.5 text-primary">${esc(String(ch['label'] ?? ''))}</span>`,
      );
    }
    lines.push(
      `${innerIndent}    <Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(clearVal)}; }}>${esc(String(p['clearLabel'] ?? 'Clear all'))}</Button></div></div>`,
    );
    return lines;
  }
  if (widget.type === 'cohort-heatmap-card') {
    const rows = Array.isArray(p['rows']) ? p['rows'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cohort-heatmap-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawRow of rows) {
      if (!rawRow || typeof rawRow !== 'object') continue;
      const r = rawRow as Record<string, unknown>;
      const vals = Array.isArray(r['values']) ? r['values'].join(', ') : '';
      lines.push(`${innerIndent}    <li>${esc(String(r['label'] ?? ''))}: [${esc(vals)}]</li>`);
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'dependency-graph-card') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="dependency-graph-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawNode of nodes) {
      if (!rawNode || typeof rawNode !== 'object') continue;
      const n = rawNode as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(n['tier'] ?? 'target'))}] ${esc(String(n['label'] ?? ''))} (${esc(String(n['status'] ?? 'healthy'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'anomaly-alert-card') {
    const metric = typeof p['metric'] === 'string' ? p['metric'] : '';
    const obs = typeof p['observed'] === 'number' ? p['observed'] : 0;
    const exp = typeof p['expected'] === 'number' ? p['expected'] : 0;
    const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
    return [
      `${innerIndent}  <Card.Root data-surface-widget="anomaly-alert-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="flex items-center justify-between text-xs"><span>${esc(metric)}</span><strong class="font-mono tabular-nums">${esc(`${obs}${unit} vs ${exp}${unit}`)}</strong></div></Card.Content></Card.Root>`,
    ];
  }
  return null;
}
