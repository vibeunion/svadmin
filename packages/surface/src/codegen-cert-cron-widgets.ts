import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderCertCronMigrationRiskWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'certificate-expiry-table') {
    const certs = Array.isArray(p['certificates']) ? p['certificates'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="certificate-expiry-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawItem of certs) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const c = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(c['protocol'] ?? 'tls'))}] ${esc(String(c['domain'] ?? ''))} (${esc(String(c['daysRemaining'] ?? 0))}d · ${esc(String(c['status'] ?? 'valid'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'cron-job-schedule-card') {
    const jobs = Array.isArray(p['jobs']) ? p['jobs'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cron-job-schedule-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawJob of jobs) {
      if (!rawJob || typeof rawJob !== 'object') continue;
      const j = rawJob as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(j['name'] ?? ''))}</strong> [${esc(String(j['schedule'] ?? ''))}] (${esc(String(j['status'] ?? 'succeeded'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'migration-history-table') {
    const migrations = Array.isArray(p['migrations']) ? p['migrations'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="migration-history-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawMig of migrations) {
      if (!rawMig || typeof rawMig !== 'object') continue;
      const m = rawMig as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(m['version'] ?? ''))} ${esc(String(m['name'] ?? ''))} (${esc(String(m['status'] ?? 'applied'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'risk-matrix-card') {
    const risks = Array.isArray(p['risks']) ? p['risks'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="risk-matrix-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawRisk of risks) {
      if (!rawRisk || typeof rawRisk !== 'object') continue;
      const r = rawRisk as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(r['title'] ?? ''))} (L${esc(String(r['likelihood'] ?? 1))}×I${esc(String(r['impact'] ?? 1))} · ${esc(String(r['mitigationStatus'] ?? 'active'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
