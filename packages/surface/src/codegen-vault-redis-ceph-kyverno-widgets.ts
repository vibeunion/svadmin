/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-52 Surface widgets.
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

export function renderVaultRedisCephKyvernoWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'vault-lease-renewal-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vault-lease-renewal-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawE of engines) {
      if (!rawE || typeof rawE !== 'object') continue;
      const eng = rawE as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(eng['mountPath'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`exp15m ${String(eng['expiringUnder15m'] ?? 0)} · failed ${String(eng['failedRenewals'] ?? 0)} [${String(eng['posture'] ?? 'renewing-healthy')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'valkey-slot-migration-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="valkey-slot-migration-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of shards) {
      if (!rawS || typeof rawS !== 'object') continue;
      const sh = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(sh['shardGroup'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`slots ${String(sh['ownedSlots'] ?? 0)} (mig ${String(sh['migratingSlots'] ?? 0)}) · mem ${String(sh['memoryFillPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'ceph-osd-scrub-health-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="ceph-osd-scrub-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawP of pools) {
      if (!rawP || typeof rawP !== 'object') continue;
      const pl = rawP as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['poolName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`degraded ${String(pl['degradedPgs'] ?? 0)} · osd ${String(pl['maxOsdFillPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'kyverno-admission-policy-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kyverno-admission-policy-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPol of policies) {
      if (!rawPol || typeof rawPol !== 'object') continue;
      const pol = rawPol as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(pol['policyName'] ?? '')} [${String(pol['mode'] ?? 'Enforce')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`blocked ${String(pol['blockedCount'] ?? 0)} · p99 ${String(pol['webhookP99Ms'] ?? 0)} ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
