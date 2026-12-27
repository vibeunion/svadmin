/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-64 Surface widgets.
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

export function renderEtcdNatsCiliumTemporalWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'etcd-raft-mvcc-compaction-card') {
    const members = Array.isArray(p['members']) ? p['members'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="etcd-raft-mvcc-compaction-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of members) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterMember'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`quota ${String(it['dbQuotaUsedPct'] ?? 0)}% · wal ${String(it['walFsyncP99Ms'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'nats-jetstream-consumer-ack-card') {
    const consumers = Array.isArray(p['consumers']) ? p['consumers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="nats-jetstream-consumer-ack-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of consumers) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['streamConsumer'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`pending ${String(it['ackPendingCount'] ?? 0)} · redeliv ${String(it['redeliveredCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cilium-bpf-conntrack-pressure-card') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cilium-bpf-conntrack-pressure-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of nodes) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['nodeDatapath'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ct ${String(it['ctMapPressurePct'] ?? 0)}% · natDrop ${String(it['natCollisionDropsPerSec'] ?? 0)}/s`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'temporal-workflow-task-backlog-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="temporal-workflow-task-backlog-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of queues) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceTaskQueue'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`s2s ${String(it['scheduleToStartP95Ms'] ?? 0)}ms · deadlock ${String(it['deadlockedWorkflowTasks'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
