/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-38 Surface widgets:
 * `design-token-audit-card`, `a11y-contrast-matrix-table`, `css-bundle-budget-card`, `agent-handoff-topology-card`.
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

export function renderDesignA11yBundleHandoffWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'design-token-audit-card') {
    const packages = Array.isArray(p['packages']) ? p['packages'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="design-token-audit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPkg of packages) {
      if (!rawPkg || typeof rawPkg !== 'object') continue;
      const pkg = rawPkg as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pkg['packageName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(pkg['zeroStyleComponents'] ?? 0)}/${String(pkg['totalComponents'] ?? 0)} zero-style · ${String(pkg['status'] ?? 'compliant')}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'a11y-contrast-matrix-table') {
    const pairs = Array.isArray(p['pairs']) ? p['pairs'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="a11y-contrast-matrix-table"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPair of pairs) {
      if (!rawPair || typeof rawPair !== 'object') continue;
      const pair = rawPair as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-medium">${escapeSvelteText(String(pair['pairName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(pair['contrastRatio'] ?? 0)}:1 · Lc ${String(pair['apcaLc'] ?? 0)} (${String(pair['status'] ?? 'aa')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'css-bundle-budget-card') {
    const bundles = Array.isArray(p['bundles']) ? p['bundles'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="css-bundle-budget-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawBundle of bundles) {
      if (!rawBundle || typeof rawBundle !== 'object') continue;
      const bundle = rawBundle as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(bundle['entryName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(bundle['brotliKb'] ?? 0)}/${String(bundle['budgetKb'] ?? 0)} KB (${String(bundle['status'] ?? 'within-budget')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'agent-handoff-topology-card') {
    const handoffs = Array.isArray(p['handoffs']) ? p['handoffs'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="agent-handoff-topology-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawHop of handoffs) {
      if (!rawHop || typeof rawHop !== 'object') continue;
      const hop = rawHop as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(hop['fromAgent'] ?? '')} -> ${String(hop['toAgent'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(hop['transferredTokens'] ?? 0)} tok (${String(hop['status'] ?? 'completed')})`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
