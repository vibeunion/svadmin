import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderGanttTransferDiffPermissionWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'gantt-milestone-track') {
    const tasks = Array.isArray(p['tasks']) ? p['tasks'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="gantt-milestone-track"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawTask of tasks) {
      if (!rawTask || typeof rawTask !== 'object') continue;
      const t = rawTask as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between"><span>${esc(String(t['label'] ?? ''))}</span><span class="font-mono">${esc(String(t['status'] ?? 'on-track'))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'transfer-bucket-card') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'assigned';
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="transfer-bucket-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="flex flex-wrap gap-1.5">`,
    ];
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      const key = String(it['key'] ?? '');
      lines.push(
        `${innerIndent}    <Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(key)}; }}>${esc(String(it['label'] ?? key))}</Button>`,
      );
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'diff-stat-summary') {
    const files = Array.isArray(p['files']) ? p['files'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="diff-stat-summary"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawFile of files) {
      if (!rawFile || typeof rawFile !== 'object') continue;
      const f = rawFile as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(f['path'] ?? ''))} (+${esc(String(f['additions'] ?? 0))} / -${esc(String(f['deletions'] ?? 0))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'permission-matrix-card') {
    const rows = Array.isArray(p['rows']) ? p['rows'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="permission-matrix-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawRow of rows) {
      if (!rawRow || typeof rawRow !== 'object') continue;
      const r = rawRow as Record<string, unknown>;
      const grants = Array.isArray(r['grants']) ? r['grants'].join(', ') : '';
      lines.push(`${innerIndent}    <li><strong>${esc(String(r['roleLabel'] ?? ''))}</strong>: [${esc(grants)}]</li>`);
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
