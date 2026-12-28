/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-68 Surface widgets.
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

export function renderIstioTrinoLonghornKeycloakWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'istio-ambient-hbone-waypoint-drift-card') {
    const waypoints = Array.isArray(p['waypoints']) ? p['waypoints'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="istio-ambient-hbone-waypoint-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of waypoints) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceWaypointService'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`hboneFail ${String(it['hboneHandshakeFailuresPerMin'] ?? 0)}/m · xdsLag ${String(it['xdsConfigSyncLagSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'trino-worker-memory-spill-skew-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="trino-worker-memory-spill-skew-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pools) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['resourceGroupCatalogPool'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`mem ${String(it['workerMemoryUsedPct'] ?? 0)}% · spill ${String(it['diskSpillGibPerMin'] ?? 0)}GiB/m`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'longhorn-volume-replica-rebuild-card') {
    const volumes = Array.isArray(p['volumes']) ? p['volumes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="longhorn-volume-replica-rebuild-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of volumes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespacePvcVolume'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`replicas ${String(it['healthyReplicas'] ?? 0)} · rebuild ${String(it['rebuildProgressPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'keycloak-realm-token-session-storm-card') {
    const realms = Array.isArray(p['realms']) ? p['realms'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="keycloak-realm-token-session-storm-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of realms) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['realmClientFlow'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`refresh ${String(it['tokenRefreshPerSec'] ?? 0)}/s · cache ${String(it['sessionCacheUsedPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
