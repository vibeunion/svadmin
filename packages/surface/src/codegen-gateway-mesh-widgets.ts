/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-38 Surface widgets:
 * `api-gateway-route-card`, `service-mesh-mtls-card`, `vector-index-health-card`, `audit-retention-policy-table`.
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

export function renderGatewayMeshVectorRetentionWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'api-gateway-route-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="api-gateway-route-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRt of routes) {
      if (!rawRt || typeof rawRt !== 'object') continue;
      const rt = rawRt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(rt['method'] ?? 'ANY')} ${String(rt['routePrefix'] ?? '/')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(rt['rps'] ?? 0)} rps · 5xx ${String(rt['error5xxPercent'] ?? 0)}% · ${String(rt['status'] ?? 'healthy')}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'service-mesh-mtls-card') {
    const edges = Array.isArray(p['edges']) ? p['edges'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="service-mesh-mtls-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawEdge of edges) {
      if (!rawEdge || typeof rawEdge !== 'object') continue;
      const edge = rawEdge as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(edge['sourceService'] ?? '')} -> ${String(edge['destinationService'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(edge['mtlsMode'] ?? 'STRICT')} · TTL ${String(edge['certTtlHours'] ?? 0)}h (${String(edge['status'] ?? 'secured')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'vector-index-health-card') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vector-index-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawIdx of indexes) {
      if (!rawIdx || typeof rawIdx !== 'object') continue;
      const idx = rawIdx as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(idx['collectionName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(idx['indexType'] ?? 'HNSW')} · R@10 ${String(idx['recallAt10Percent'] ?? 0)}% (${String(idx['status'] ?? 'optimal')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'audit-retention-policy-table') {
    const streams = Array.isArray(p['streams']) ? p['streams'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="audit-retention-policy-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawSt of streams) {
      if (!rawSt || typeof rawSt !== 'object') continue;
      const st = rawSt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(st['logStream'] ?? '')} [${String(st['framework'] ?? 'SOC2')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(st['retentionDays'] ?? 0)}d/${String(st['requiredMinDays'] ?? 0)}d (${String(st['status'] ?? 'compliant')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
