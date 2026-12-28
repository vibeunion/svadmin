/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-66 Surface widgets.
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

export function renderCertmanagerIcebergEnvoyKedaWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'certmanager-certificate-renewal-drift-card') {
    const certs = Array.isArray(p['certificates']) ? p['certificates'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="certmanager-certificate-renewal-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of certs) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceCertificateIssuer'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ttl ${String(it['hoursUntilExpiry'] ?? 0)}h · fail ${String(it['failedAcmeOrders'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'iceberg-manifest-delete-amplification-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="iceberg-manifest-delete-amplification-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['catalogNamespaceTable'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`eqDel ${String(it['equalityDeleteFiles'] ?? 0)} · small ${String(it['smallDataFilesPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'envoy-aigateway-tenant-tpm-throttle-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="envoy-aigateway-tenant-tpm-throttle-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tenants) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['tenantModelRoute'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`tpm ${String(it['tpmUsedPct'] ?? 0)}% · 429s ${String(it['throttled429PerMin'] ?? 0)}/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'keda-scaledobject-hpa-thrash-card') {
    const scalers = Array.isArray(p['scalers']) ? p['scalers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="keda-scaledobject-hpa-thrash-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of scalers) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['scaledObjectTrigger'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ev ${String(it['scaleEventsLastHour'] ?? 0)}/h · err ${String(it['triggerMetricErrors'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
