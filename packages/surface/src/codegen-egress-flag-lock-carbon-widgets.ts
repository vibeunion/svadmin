/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-45 Surface widgets:
 * `egress-allowlist-audit-card`, `feature-flag-blast-radius-card`,
 * `db-lock-contention-card`, `greenops-carbon-intensity-card`.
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

export function renderEgressFlagLockCarbonWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'egress-allowlist-audit-card') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="egress-allowlist-audit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRule of rules) {
      if (!rawRule || typeof rawRule !== 'object') continue;
      const r = rawRule as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(r['destinationPattern'] ?? '')} [${String(r['protocolPort'] ?? '')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`SSRF deny ${String(r['deniedSsrfAttempts'] ?? 0)} [${String(r['verdict'] ?? 'enforced')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'feature-flag-blast-radius-card') {
    const flags = Array.isArray(p['flags']) ? p['flags'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="feature-flag-blast-radius-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawFlag of flags) {
      if (!rawFlag || typeof rawFlag !== 'object') continue;
      const f = rawFlag as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(f['flagKey'] ?? '')} (${String(f['ownerTeam'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(f['exposedTenants'] ?? 0)}/${String(f['totalTenants'] ?? 1)} [${String(f['posture'] ?? 'contained')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'db-lock-contention-card') {
    const blockers = Array.isArray(p['blockers']) ? p['blockers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="db-lock-contention-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawBlk of blockers) {
      if (!rawBlk || typeof rawBlk !== 'object') continue;
      const b = rawBlk as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`PID ${String(b['blockerPid'] ?? 0)} ${String(b['relationName'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(b['blockedWaitersCount'] ?? 0)} waiters (${String(b['maxWaitDurationMs'] ?? 0)}ms [${String(b['severity'] ?? 'nominal')}])`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'greenops-carbon-intensity-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="greenops-carbon-intensity-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawReg of regions) {
      if (!rawReg || typeof rawReg !== 'object') continue;
      const rg = rawReg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(rg['regionLabel'] ?? '')} (renewable ${String(rg['renewablePercent'] ?? 0)}%)`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(rg['gramsCo2PerKwh'] ?? 0)} gCO2/kWh [${String(rg['band'] ?? 'low-carbon')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
