/**
 * Horizon-71: Zero-<style> Svelte 5 codegen emitter for RookcephBluestoreCrushQuorumCard,
 * PulsarBookkeeperEnsembleAckCard, HarborOciCosignImmutabilityCard, and
 * SupersetCelerySqlQueryTimeoutCard.
 */

function escapeSvelteText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}
import type { SurfaceWidget } from './types.js';

export function renderRookcephPulsarHarborSupersetWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props;

  if (widget.type === 'rookceph-bluestore-crush-quorum-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="rookceph-bluestore-crush-quorum-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pools) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterPoolCrushDomain'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`pgDeg ${String(it['undersizedOrDegradedPgs'] ?? 0)} · osd ${String(it['maxOsdNearfullUsedPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'pulsar-bookkeeper-ensemble-ack-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="pulsar-bookkeeper-ensemble-ack-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of topics) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['tenantNamespaceTopicQuorum'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`underRep ${String(it['underReplicatedLedgers'] ?? 0)} · fsyncP99 ${String(it['bookieJournalSyncP99Ms'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'harbor-oci-cosign-immutability-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="harbor-oci-cosign-immutability-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of artifacts) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['projectRepositoryDigestTag'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`cve ${String(it['criticalHighCvesCount'] ?? 0)} · unsigned ${String(it['unsignedPullAttemptsCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'superset-celery-sql-query-timeout-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="superset-celery-sql-query-timeout-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of queues) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['databaseEngineCeleryQueue'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`queued ${String(it['queuedAsyncQueriesCount'] ?? 0)} · p95 ${String(it['queryExecutionP95Sec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
