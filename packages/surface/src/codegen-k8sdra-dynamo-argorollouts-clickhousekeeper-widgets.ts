/**
 * Horizon-81: Zero-<style> Svelte 5 codegen emitter for
 * K8sDraDeviceClassClaimAllocationCard, NvidiaDynamoDisaggregatedKvTransferCard,
 * ArgoRolloutsCanaryAnalysisRunHealthCard, and ClickhouseKeeperRaftQuorumSnapshotCard.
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

export function renderK8sdraDynamoArgorolloutsClickhousekeeperWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'k8s-dra-device-class-claim-allocation-card') {
    const slices = Array.isArray(p['slices']) ? p['slices'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="k8s-dra-device-class-claim-allocation-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of slices) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['deviceClassResourceSlicePool'] ?? ''))}</span><span class="font-mono text-muted-foreground">alloc ${escapeSvelteText(String(it['allocatedDevicesRatioPct'] ?? 0))}% · pending ${escapeSvelteText(String(it['pendingClaimsCount'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'nvidia-dynamo-disaggregated-kv-transfer-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="nvidia-dynamo-disaggregated-kv-transfer-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of routes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['dynamoGraphPrefillDecodeRoute'] ?? ''))}</span><span class="font-mono text-muted-foreground">overlap ${escapeSvelteText(String(it['prefixOverlapHitRatePct'] ?? 0))}% · nixl ${escapeSvelteText(String(it['nixlTransferThroughputGbps'] ?? 0))}Gbps</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'argo-rollouts-canary-analysis-run-health-card') {
    const runs = Array.isArray(p['analysisRuns']) ? p['analysisRuns'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="argo-rollouts-canary-analysis-run-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of runs) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['rolloutNamespaceCanaryTarget'] ?? ''))}</span><span class="font-mono text-muted-foreground">weight ${escapeSvelteText(String(it['canaryTrafficWeightPct'] ?? 0))}% · streak ${escapeSvelteText(String(it['consecutiveSuccessCount'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'clickhouse-keeper-raft-quorum-snapshot-card') {
    const ensembles = Array.isArray(p['ensembles']) ? p['ensembles'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="clickhouse-keeper-raft-quorum-snapshot-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of ensembles) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['keeperEnsembleShardCluster'] ?? ''))}</span><span class="font-mono text-muted-foreground">queued ${escapeSvelteText(String(it['outstandingRequestsCount'] ?? 0))} · lag ${escapeSvelteText(String(it['raftLogReplicationLagEntries'] ?? 0))}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
