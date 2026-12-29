/**
 * Horizon-80: Zero-<style> Svelte 5 codegen emitter for
 * GatewayInferencepoolEppKvRoutingCard, KuberayServeGcsAutoscalingHealthCard,
 * TemporalStickyCacheNexusBacklogCard, and IcebergV3DeletionVectorManifestHealthCard.
 */

import type { SurfaceWidget } from './types.js';

function escapeSvelteText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderInferencepoolKuberayTemporalnexusIcebergv3WidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'gateway-inferencepool-epp-kv-routing-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="gateway-inferencepool-epp-kv-routing-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pools) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['poolObjectiveModelRoute'] ?? ''))}</span><span class="font-mono text-muted-foreground">kv ${escapeSvelteText(String(it['avgKvCacheUtilizationPct'] ?? 0))}% · prefixHit ${escapeSvelteText(String(it['prefixIndexerHitRatioPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'kuberay-serve-gcs-autoscaling-health-card') {
    const deployments = Array.isArray(p['deployments']) ? p['deployments'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kuberay-serve-gcs-autoscaling-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of deployments) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['rayServiceDeploymentCluster'] ?? ''))}</span><span class="font-mono text-muted-foreground">queued ${escapeSvelteText(String(it['queuedQueriesCount'] ?? 0))} · gcsMem ${escapeSvelteText(String(it['gcsRedisMemoryUsedPct'] ?? 0))}%</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'temporal-sticky-cache-nexus-backlog-card') {
    const taskQueues = Array.isArray(p['taskQueues']) ? p['taskQueues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="temporal-sticky-cache-nexus-backlog-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of taskQueues) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceTaskQueueNexusEndpoint'] ?? ''))}</span><span class="font-mono text-muted-foreground">sticky ${escapeSvelteText(String(it['stickyCacheSize'] ?? 0))} · lockP99 ${escapeSvelteText(String(it['workflowLockUserLatencyP99Ms'] ?? 0))}ms</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'iceberg-v3-deletion-vector-manifest-health-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="iceberg-v3-deletion-vector-manifest-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tables) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['catalogNamespaceTableSpec'] ?? ''))}</span><span class="font-mono text-muted-foreground">manifests ${escapeSvelteText(String(it['activeManifestCount'] ?? 0))} · orphan ${escapeSvelteText(String(it['orphanRetentionDays'] ?? 0))}d</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
