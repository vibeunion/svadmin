/**
 * Zero-<style> Svelte 5 codegen emitters for Horizon-49 OpenUI Surface widgets.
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

export function renderRaftVexRebalanceKvcacheWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'etcd-raft-quorum-card') {
    const members = Array.isArray(p['members']) ? p['members'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="etcd-raft-quorum-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawM of members) {
      if (!rawM || typeof rawM !== 'object') continue;
      const m = rawM as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(m['memberName'] ?? '')} [${String(m['role'] ?? 'follower')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`fsync ${String(m['walFsyncP99Ms'] ?? 0)}ms [${String(m['posture'] ?? 'voter-healthy')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'supply-chain-cve-vex-card') {
    const findings = Array.isArray(p['findings']) ? p['findings'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="supply-chain-cve-vex-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawF of findings) {
      if (!rawF || typeof rawF !== 'object') continue;
      const f = rawF as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(f['cveId'] ?? '')} · ${String(f['packageName'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`CVSS ${String(f['cvssScore'] ?? 0)} · VEX=${String(f['vexStatus'] ?? 'affected')}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'kafka-consumer-rebalance-card') {
    const groups = Array.isArray(p['groups']) ? p['groups'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kafka-consumer-rebalance-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawG of groups) {
      if (!rawG || typeof rawG !== 'object') continue;
      const g = rawG as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(g['groupId'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(g['totalLagRecords'] ?? 0)} · reb ${String(g['rebalances1h'] ?? 0)} [${String(g['posture'] ?? 'cooperative-stable')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'gpu-kv-cache-eviction-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="gpu-kv-cache-eviction-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPl of pools) {
      if (!rawPl || typeof rawPl !== 'object') continue;
      const pl = rawPl as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['poolName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`KV ${String(pl['kvBlocksUsedPct'] ?? 0)}% · hit ${String(pl['prefixHitPct'] ?? 0)}% [${String(pl['posture'] ?? 'paged-optimal')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
