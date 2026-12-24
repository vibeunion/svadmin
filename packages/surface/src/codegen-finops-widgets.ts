import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderFinOpsTraceWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'quota-usage-card') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="quota-usage-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="flex flex-col gap-2">`,
    ];
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      const unit = typeof it['unit'] === 'string' && it['unit'] ? ` ${it['unit']}` : '';
      lines.push(
        `${innerIndent}    <div class="flex items-center justify-between text-xs"><span>${esc(String(it['label'] ?? ''))}</span><strong class="font-mono tabular-nums">${esc(`${it['used'] ?? 0}/${it['limit'] ?? 0}${unit}`)}</strong></div>`,
      );
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'trace-span-waterfall') {
    const spans = Array.isArray(p['spans']) ? p['spans'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="trace-span-waterfall"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawSpan of spans) {
      if (!rawSpan || typeof rawSpan !== 'object') continue;
      const sp = rawSpan as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(sp['status'] ?? 'ok'))}] ${esc(String(sp['name'] ?? ''))} (+${esc(String(sp['startMs'] ?? 0))}ms · ${esc(String(sp['durationMs'] ?? 0))}ms)</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'decision-matrix-card') {
    const options = Array.isArray(p['options']) ? p['options'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="decision-matrix-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawOpt of options) {
      if (!rawOpt || typeof rawOpt !== 'object') continue;
      const opt = rawOpt as Record<string, unknown>;
      lines.push(`${innerIndent}    <li><strong>${esc(String(opt['label'] ?? ''))}</strong></li>`);
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'date-preset-bar') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'window';
    const presets = Array.isArray(p['presets']) ? p['presets'] : [];
    const lines = [
      `${innerIndent}  <div data-surface-widget="date-preset-bar" class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-xs"><span class="font-semibold">${esc(title)}</span><div class="flex flex-wrap gap-1">`,
    ];
    for (const rawPreset of presets) {
      if (!rawPreset || typeof rawPreset !== 'object') continue;
      const pr = rawPreset as Record<string, unknown>;
      const val = String(pr['value'] ?? '');
      lines.push(
        `${innerIndent}    <Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(val)}; }}>${esc(String(pr['label'] ?? val))}</Button>`,
      );
    }
    lines.push(`${innerIndent}  </div></div>`);
    return lines;
  }
  return null;
}
