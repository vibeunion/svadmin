/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-43 Surface widgets:
 * `supply-chain-attestation-card`, `queue-dead-letter-card`, `tenant-quota-anomaly-card`, `search-relevance-bench-card`.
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

export function renderSlsaDlqQuotaSearchWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'supply-chain-attestation-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="supply-chain-attestation-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawArt of artifacts) {
      if (!rawArt || typeof rawArt !== 'object') continue;
      const a = rawArt as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(a['artifactName'] ?? '')} [SLSA ${String(a['slsaLevel'] ?? 'L1')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(a['digestShort'] ?? '')} [${String(a['gateStatus'] ?? 'verified')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'queue-dead-letter-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="queue-dead-letter-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawQ of queues) {
      if (!rawQ || typeof rawQ !== 'object') continue;
      const q = rawQ as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(q['queueName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(q['deadLetterCount'] ?? 0)} msgs [${String(q['failureClass'] ?? '')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'tenant-quota-anomaly-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="tenant-quota-anomaly-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawTen of tenants) {
      if (!rawTen || typeof rawTen !== 'object') continue;
      const t = rawTen as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(t['tenantName'] ?? '')} (${String(t['tier'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(t['burstRps'] ?? 0)}/${String(t['baselineRps'] ?? 0)} RPS [${String(t['posture'] ?? 'isolated')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'search-relevance-bench-card') {
    const cohorts = Array.isArray(p['cohorts']) ? p['cohorts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="search-relevance-bench-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawCoh of cohorts) {
      if (!rawCoh || typeof rawCoh !== 'object') continue;
      const c = rawCoh as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(c['cohortName'] ?? '')} (${String(c['retrieverMode'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`NDCG ${String(c['ndcgAt10'] ?? 0)} [${String(c['verdict'] ?? 'optimal')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
