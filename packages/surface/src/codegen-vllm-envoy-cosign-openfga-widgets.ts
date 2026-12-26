/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-54 Surface widgets.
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

export function renderVllmEnvoyCosignOpenfgaWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'vllm-speculative-decode-card') {
    const decoders = Array.isArray(p['decoders']) ? p['decoders'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="vllm-speculative-decode-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawD of decoders) {
      if (!rawD || typeof rawD !== 'object') continue;
      const d = rawD as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(d['modelPair'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`accept ${String(d['acceptancePct'] ?? 0)}% · ${String(d['speedupRatio'] ?? 1)}x`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'envoy-outlier-circuit-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="envoy-outlier-circuit-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawC of clusters) {
      if (!rawC || typeof rawC !== 'object') continue;
      const cl = rawC as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(cl['clusterName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`ejected ${String(cl['ejectedPct'] ?? 0)}% · overflow ${String(cl['overflowCount'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cosign-rekor-attestation-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cosign-rekor-attestation-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawA of artifacts) {
      if (!rawA || typeof rawA !== 'object') continue;
      const art = rawA as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(art['artifactDigest'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`sigs ${String(art['verifiedSignatures'] ?? 0)} · rekor ${String(Boolean(art['rekorAnchored']))}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'openfga-rebac-tuple-lag-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="openfga-rebac-tuple-lag-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawS of stores) {
      if (!rawS || typeof rawS !== 'object') continue;
      const st = rawS as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(st['storeModel'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`depth ${String(st['maxGraphDepth'] ?? 1)} · lag ${String(st['changelogLagMs'] ?? 0)}ms`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
