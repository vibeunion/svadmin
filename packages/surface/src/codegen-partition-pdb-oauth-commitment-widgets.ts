/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-46 Surface widgets:
 * `kafka-partition-skew-card`, `k8s-pdb-eviction-readiness-card`,
 * `oauth-token-scope-audit-card`, `finops-commitment-coverage-card`.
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

export function renderPartitionPdbOauthCommitmentWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'kafka-partition-skew-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="kafka-partition-skew-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawTopic of topics) {
      if (!rawTopic || typeof rawTopic !== 'object') continue;
      const t = rawTopic as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(t['topicName'] ?? '')} (${String(t['partitionCount'] ?? 1)}p)`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(t['maxPartitionLag'] ?? 0)}/${String(t['medianPartitionLag'] ?? 0)} [${String(t['posture'] ?? 'balanced')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'k8s-pdb-eviction-readiness-card') {
    const budgets = Array.isArray(p['budgets']) ? p['budgets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="k8s-pdb-eviction-readiness-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawBgt of budgets) {
      if (!rawBgt || typeof rawBgt !== 'object') continue;
      const b = rawBgt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(b['workloadName'] ?? '')} (ns/${String(b['namespace'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`allow ${String(b['disruptionsAllowed'] ?? 0)} [${String(b['status'] ?? 'drain-safe')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'oauth-token-scope-audit-card') {
    const clients = Array.isArray(p['clients']) ? p['clients'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="oauth-token-scope-audit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawCli of clients) {
      if (!rawCli || typeof rawCli !== 'object') continue;
      const c = rawCli as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(c['clientName'] ?? '')} [${String(c['grantType'] ?? '')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`TTL ${String(c['ttlHours'] ?? 0)}h [${String(c['risk'] ?? 'scoped-short-lived')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'finops-commitment-coverage-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="finops-commitment-coverage-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPool of pools) {
      if (!rawPool || typeof rawPool !== 'object') continue;
      const pl = rawPool as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['poolLabel'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${cur}${String(pl['committedSpendUsd'] ?? 0)}/${cur}${String(pl['totalEligibleSpendUsd'] ?? 0)} [${String(pl['grade'] ?? 'optimal')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
