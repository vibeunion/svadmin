/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-40 Surface widgets:
 * `dora-metrics-scorecard`, `waf-threat-rule-table`, `gpu-cluster-utilization-card`, `change-freeze-calendar-card`.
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

export function renderDoraWafGpuFreezeWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'dora-metrics-scorecard') {
    const teams = Array.isArray(p['teams']) ? p['teams'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="dora-metrics-scorecard"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawTeam of teams) {
      if (!rawTeam || typeof rawTeam !== 'object') continue;
      const t = rawTeam as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(t['teamName'] ?? '')} (${String(t['deploymentFrequencyPerDay'] ?? 0)}/day)`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lead ${String(t['leadTimeHours'] ?? 0)}h · CFR ${String(t['changeFailureRatePercent'] ?? 0)}% [${String(t['band'] ?? 'high')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'waf-threat-rule-table') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="waf-threat-rule-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRule of rules) {
      if (!rawRule || typeof rawRule !== 'object') continue;
      const r = rawRule as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(r['ruleId'] ?? '')} · ${String(r['ruleName'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(r['blockedRequests'] ?? 0)}/${String(r['matchedRequests'] ?? 0)} [${String(r['action'] ?? 'block')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'gpu-cluster-utilization-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="gpu-cluster-utilization-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPool of pools) {
      if (!rawPool || typeof rawPool !== 'object') continue;
      const pool = rawPool as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(pool['poolName'] ?? '')} [${String(pool['acceleratorType'] ?? '')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`SM ${String(pool['smUtilizationPercent'] ?? 0)}% · VRAM ${String(pool['vramUsedGb'] ?? 0)}/${String(pool['vramTotalGb'] ?? 0)}GB (${String(pool['status'] ?? 'optimal')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'change-freeze-calendar-card') {
    const windows = Array.isArray(p['windows']) ? p['windows'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="change-freeze-calendar-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawWin of windows) {
      if (!rawWin || typeof rawWin !== 'object') continue;
      const win = rawWin as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(win['windowTitle'] ?? '')} (${String(win['scope'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(win['remainingHours'] ?? 0)}h left [${String(win['state'] ?? 'active')} · ${String(win['enforcement'] ?? 'strict-lock')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
