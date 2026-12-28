/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-69 Surface widgets.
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

export function renderDebeziumVeleroLokiAirflowWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'debezium-cdc-wal-backlog-drift-card') {
    const connectors = Array.isArray(p['connectors']) ? p['connectors'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="debezium-cdc-wal-backlog-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of connectors) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['connectorSlotTopic'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`wal ${String(it['retainedWalGib'] ?? 0)}GiB · lag ${String(it['replicationLagSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'velero-csi-backup-restore-rpo-card') {
    const schedules = Array.isArray(p['schedules']) ? p['schedules'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="velero-csi-backup-restore-rpo-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of schedules) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterScheduleBsl'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`age ${String(it['lastSuccessAgeMinutes'] ?? 0)}m · upload ${String(it['pendingDataUploadGib'] ?? 0)}GiB`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'loki-ingester-stream-cardinality-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="loki-ingester-stream-cardinality-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of tenants) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['tenantNamespaceStream'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`streams ${String(it['activeStreamsCount'] ?? 0)} · mem ${String(it['ingesterMemoryUsedPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'airflow-dag-scheduler-sla-zombie-card') {
    const dags = Array.isArray(p['dags']) ? p['dags'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="airflow-dag-scheduler-sla-zombie-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of dags) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['dagBundlePoolQueue'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`zombies ${String(it['zombieTasksCount'] ?? 0)} · lag ${String(it['schedulerLoopLagSec'] ?? 0)}s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
