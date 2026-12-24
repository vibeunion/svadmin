import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderRolloutSchemaCostBreadcrumbWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'breadcrumb-bar') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'scope';
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const lines = [
      `${innerIndent}  <nav aria-label=${JSON.stringify(title || 'Breadcrumb')} data-surface-widget="breadcrumb-bar" class="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs">`,
    ];
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      const key = String(it['key'] ?? '');
      lines.push(
        `${innerIndent}    <Button type="button" variant="ghost" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(key)}; }}>${esc(String(it['label'] ?? key))}</Button>`,
      );
    }
    lines.push(`${innerIndent}  </nav>`);
    return lines;
  }
  if (widget.type === 'schema-field-table') {
    const fields = Array.isArray(p['fields']) ? p['fields'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="schema-field-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawFld of fields) {
      if (!rawFld || typeof rawFld !== 'object') continue;
      const f = rawFld as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(f['name'] ?? ''))}</strong>: ${esc(String(f['type'] ?? 'string'))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'release-rollout-card') {
    const version = typeof p['version'] === 'string' ? p['version'] : '';
    const waves = Array.isArray(p['waves']) ? p['waves'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="release-rollout-card"><Card.Header><Card.Title>${esc(title)} (${esc(version)})</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawWave of waves) {
      if (!rawWave || typeof rawWave !== 'object') continue;
      const w = rawWave as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(w['label'] ?? ''))}: ${esc(String(w['weightPercent'] ?? 0))}% (${esc(String(w['status'] ?? 'pending'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'cost-breakdown-card') {
    const currency = typeof p['currency'] === 'string' ? p['currency'] : '$';
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cost-breakdown-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(it['label'] ?? ''))}: ${esc(currency)}${esc(String(it['amount'] ?? 0))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
