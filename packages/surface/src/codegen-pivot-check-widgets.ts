import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderPivotCheckCascaderSlaWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'check-card-group') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'selection';
    const options = Array.isArray(p['options']) ? p['options'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="check-card-group"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="grid gap-2 sm:grid-cols-2">`,
    ];
    for (const rawOpt of options) {
      if (!rawOpt || typeof rawOpt !== 'object') continue;
      const opt = rawOpt as Record<string, unknown>;
      const val = String(opt['value'] ?? '');
      lines.push(
        `${innerIndent}    <Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(val)}; }}>${esc(String(opt['title'] ?? val))}</Button>`,
      );
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'pivot-cross-tab') {
    const rows = Array.isArray(p['rows']) ? p['rows'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="pivot-cross-tab"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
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
  if (widget.type === 'cascader-path-bar') {
    const path = Array.isArray(p['path']) ? p['path'] : [];
    const crumbs = path
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it) => esc(String(it['label'] ?? it['key'] ?? '')))
      .join(' / ');
    return [
      `${innerIndent}  <div data-surface-widget="cascader-path-bar" class="flex items-center gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-xs"><span class="font-semibold">${esc(title)}</span><span>${crumbs}</span></div>`,
    ];
  }
  if (widget.type === 'sla-countdown-card') {
    const rem = typeof p['remainingMinutes'] === 'number' ? p['remainingMinutes'] : 0;
    const budget = typeof p['budgetMinutes'] === 'number' ? p['budgetMinutes'] : 60;
    return [
      `${innerIndent}  <Card.Root data-surface-widget="sla-countdown-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="flex items-center justify-between font-mono text-xs"><span>SLA Window</span><strong>${esc(`${rem}m / ${budget}m`)}</strong></div></Card.Content></Card.Root>`,
    ];
  }
  return null;
}
