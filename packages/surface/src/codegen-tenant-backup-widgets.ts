import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderTenantBackupDnsAbTestWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'tenant-isolation-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tenant-isolation-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawItem of tenants) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const t = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(t['name'] ?? ''))}</strong> [${esc(String(t['isolationMode'] ?? 'shared-rls'))} · ${esc(String(t['kmsMode'] ?? 'shared'))}] (CPU ${esc(String(t['cpuPercent'] ?? 0))}%)</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'backup-snapshot-table') {
    const snapshots = Array.isArray(p['snapshots']) ? p['snapshots'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="backup-snapshot-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawSnap of snapshots) {
      if (!rawSnap || typeof rawSnap !== 'object') continue;
      const s = rawSnap as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(s['cluster'] ?? ''))} (RPO ${esc(String(s['rpoMinutes'] ?? 0))}m · ${esc(String(s['sizeGb'] ?? 0))} GB · ${esc(String(s['restoreDrillStatus'] ?? 'verified'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'dns-record-table') {
    const records = Array.isArray(p['records']) ? p['records'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="dns-record-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawRec of records) {
      if (!rawRec || typeof rawRec !== 'object') continue;
      const r = rawRec as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(r['recordType'] ?? 'A'))}] ${esc(String(r['name'] ?? ''))} -&gt; ${esc(String(r['target'] ?? ''))} (TTL ${esc(String(r['ttlSeconds'] ?? 300))}s · ${esc(String(r['propagationStatus'] ?? 'propagated'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'ab-experiment-card') {
    const variants = Array.isArray(p['variants']) ? p['variants'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="ab-experiment-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawVar of variants) {
      if (!rawVar || typeof rawVar !== 'object') continue;
      const v = rawVar as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(v['name'] ?? ''))}</strong>: ${esc(String(v['conversionRatePercent'] ?? 0))}% (n=${esc(String(v['sampleSize'] ?? 0))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
