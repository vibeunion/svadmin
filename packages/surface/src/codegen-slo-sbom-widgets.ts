/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-39 Surface widgets:
 * `slo-burn-rate-card`, `sbom-vulnerability-table`, `chaos-experiment-card`, `quota-entitlement-table`.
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

export function renderSloSbomChaosEntitlementWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'slo-burn-rate-card') {
    const objectives = Array.isArray(p['objectives']) ? p['objectives'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="slo-burn-rate-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawObj of objectives) {
      if (!rawObj || typeof rawObj !== 'object') continue;
      const obj = rawObj as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(obj['service'] ?? '')} · ${String(obj['sloName'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`budget ${String(obj['budgetRemainingPercent'] ?? 0)}% · 1h ${String(obj['fastBurn1h'] ?? 0)}x (${String(obj['alertState'] ?? 'healthy')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'sbom-vulnerability-table') {
    const packages = Array.isArray(p['packages']) ? p['packages'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="sbom-vulnerability-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPkg of packages) {
      if (!rawPkg || typeof rawPkg !== 'object') continue;
      const pkg = rawPkg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(pkg['packageName'] ?? '')}@${String(pkg['version'] ?? '')} (${String(pkg['cveId'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`CVSS ${String(pkg['cvssScore'] ?? 0)} · EPSS ${String(pkg['epssPercent'] ?? 0)}% [${String(pkg['vexStatus'] ?? 'affected')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'chaos-experiment-card') {
    const experiments = Array.isArray(p['experiments']) ? p['experiments'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="chaos-experiment-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawExp of experiments) {
      if (!rawExp || typeof rawExp !== 'object') continue;
      const exp = rawExp as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(exp['title'] ?? '')} [${String(exp['faultType'] ?? '')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`MTTR ${String(exp['recoverySeconds'] ?? 0)}s/${String(exp['mttrTargetSeconds'] ?? 0)}s (${String(exp['status'] ?? 'passed')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'quota-entitlement-table') {
    const entitlements = Array.isArray(p['entitlements']) ? p['entitlements'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="quota-entitlement-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawEnt of entitlements) {
      if (!rawEnt || typeof rawEnt !== 'object') continue;
      const ent = rawEnt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(ent['featureLabel'] ?? '')} [${String(ent['planTier'] ?? 'pro')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(ent['usedUnits'] ?? 0)}/${String(ent['limitUnits'] ?? 0)} ${String(ent['unit'] ?? '')} (${String(ent['enforcement'] ?? 'hard-block')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
