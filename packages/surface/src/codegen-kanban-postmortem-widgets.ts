import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderKanbanPostmortemFlagApiWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'kanban-swimlane') {
    const lanes = Array.isArray(p['lanes']) ? p['lanes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kanban-swimlane"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="grid gap-2 sm:grid-cols-3">`,
    ];
    for (const rawLane of lanes) {
      if (!rawLane || typeof rawLane !== 'object') continue;
      const lane = rawLane as Record<string, unknown>;
      const cards = Array.isArray(lane['cards']) ? lane['cards'] : [];
      lines.push(
        `${innerIndent}    <div class="rounded-[4px] border border-border p-2 text-xs"><strong>${esc(String(lane['label'] ?? lane['id'] ?? ''))}</strong> (${cards.length})</div>`,
      );
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'incident-postmortem-card') {
    const incId = typeof p['incidentId'] === 'string' ? p['incidentId'] : 'INC';
    const rootCause = typeof p['rootCause'] === 'string' ? p['rootCause'] : '';
    return [
      `${innerIndent}  <Card.Root data-surface-widget="incident-postmortem-card"><Card.Header><Card.Title>${esc(`${incId}: ${title}`)}</Card.Title></Card.Header><Card.Content><p class="text-xs text-muted-foreground">${esc(rootCause)}</p></Card.Content></Card.Root>`,
    ];
  }
  if (widget.type === 'feature-flag-table') {
    const flags = Array.isArray(p['flags']) ? p['flags'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="feature-flag-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawFlag of flags) {
      if (!rawFlag || typeof rawFlag !== 'object') continue;
      const f = rawFlag as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(f['key'] ?? ''))}: ${f['enabled'] === true ? 'ON' : 'OFF'} (${esc(String(f['rolloutPercent'] ?? 0))}%)</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'api-endpoint-catalog') {
    const endpoints = Array.isArray(p['endpoints']) ? p['endpoints'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="api-endpoint-catalog"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawEp of endpoints) {
      if (!rawEp || typeof rawEp !== 'object') continue;
      const ep = rawEp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(ep['method'] ?? 'GET'))} ${esc(String(ep['path'] ?? '/'))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
