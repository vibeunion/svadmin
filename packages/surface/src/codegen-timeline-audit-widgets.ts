import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderTimelineAuditRateLimitEnvWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'timeline-feed') {
    const events = Array.isArray(p['events']) ? p['events'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="timeline-feed"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ol class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawEv of events) {
      if (!rawEv || typeof rawEv !== 'object') continue;
      const ev = rawEv as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(ev['timestamp'] ?? ''))}] ${esc(String(ev['title'] ?? ''))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ol></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'audit-diff-card') {
    const changes = Array.isArray(p['changes']) ? p['changes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="audit-diff-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawChg of changes) {
      if (!rawChg || typeof rawChg !== 'object') continue;
      const c = rawChg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(c['field'] ?? ''))} (${esc(String(c['kind'] ?? 'modified'))}): ${esc(String(c['before'] ?? '—'))} -&gt; ${esc(String(c['after'] ?? '—'))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'rate-limit-gauge') {
    const used = typeof p['used'] === 'number' ? p['used'] : 0;
    const limit = typeof p['limit'] === 'number' ? p['limit'] : 100;
    const unit = typeof p['unit'] === 'string' && p['unit'] ? ` ${p['unit']}` : '';
    return [
      `${innerIndent}  <Card.Root data-surface-widget="rate-limit-gauge"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><p class="font-mono text-xs tabular-nums">${esc(`${used} / ${limit}${unit}`)}</p></Card.Content></Card.Root>`,
    ];
  }
  if (widget.type === 'environment-matrix') {
    const rows = Array.isArray(p['rows']) ? p['rows'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="environment-matrix"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawRow of rows) {
      if (!rawRow || typeof rawRow !== 'object') continue;
      const r = rawRow as Record<string, unknown>;
      lines.push(`${innerIndent}    <li>${esc(String(r['serviceLabel'] ?? r['serviceId'] ?? ''))}</li>`);
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
