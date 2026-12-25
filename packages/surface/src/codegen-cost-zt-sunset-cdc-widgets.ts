/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-44 Surface widgets:
 * `cost-anomaly-attribution-card`, `zero-trust-device-posture-card`,
 * `api-deprecation-sunset-card`, `cdc-replication-slot-card`.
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

export function renderCostZtSunsetCdcWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'cost-anomaly-attribution-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const drivers = Array.isArray(p['drivers']) ? p['drivers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cost-anomaly-attribution-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawDrv of drivers) {
      if (!rawDrv || typeof rawDrv !== 'object') continue;
      const d = rawDrv as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(d['dimensionLabel'] ?? '')} [${String(d['costCategory'] ?? '')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${cur}${String(d['observedDailyUsd'] ?? 0)} vs ${cur}${String(d['baselineDailyUsd'] ?? 0)} (${String(d['sigmaZScore'] ?? 0)}σ [${String(d['severity'] ?? 'normal')}])`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'zero-trust-device-posture-card') {
    const cohorts = Array.isArray(p['cohorts']) ? p['cohorts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="zero-trust-device-posture-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawCoh of cohorts) {
      if (!rawCoh || typeof rawCoh !== 'object') continue;
      const c = rawCoh as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(c['cohortLabel'] ?? '')} (${String(c['platform'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`mTLS ${String(c['mtlsBoundCount'] ?? 0)}/${String(c['totalEndpoints'] ?? 0)} [${String(c['verdict'] ?? 'trusted')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'api-deprecation-sunset-card') {
    const endpoints = Array.isArray(p['endpoints']) ? p['endpoints'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="api-deprecation-sunset-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawEp of endpoints) {
      if (!rawEp || typeof rawEp !== 'object') continue;
      const ep = rawEp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(ep['endpointRoute'] ?? '')} -> ${String(ep['replacementRoute'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(ep['daysUntilSunset'] ?? 0)}d [${String(ep['urgency'] ?? 'planned')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cdc-replication-slot-card') {
    const slots = Array.isArray(p['slots']) ? p['slots'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cdc-replication-slot-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawSlot of slots) {
      if (!rawSlot || typeof rawSlot !== 'object') continue;
      const s = rawSlot as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(s['slotName'] ?? '')} (${String(s['sinkConnector'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`WAL ${String(s['retainedWalMb'] ?? 0)}/${String(s['maxSafeWalMb'] ?? 0)} MB [${String(s['health'] ?? 'healthy')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
