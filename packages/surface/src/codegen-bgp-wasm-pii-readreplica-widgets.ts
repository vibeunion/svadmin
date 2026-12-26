/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-48 Surface widgets:
 * `bgp-route-health-card`, `wasm-plugin-sandbox-card`,
 * `pii-column-classification-card`, `read-replica-routing-card`.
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

export function renderBgpWasmPiiReadreplicaWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'bgp-route-health-card') {
    const peers = Array.isArray(p['peers']) ? p['peers'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="bgp-route-health-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPeer of peers) {
      if (!rawPeer || typeof rawPeer !== 'object') continue;
      const pr = rawPeer as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`AS${String(pr['peerAsn'] ?? 0)} ${String(pr['peerLabel'] ?? '')}`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`pfx ${String(pr['acceptedPrefixes'] ?? 0)}/${String(pr['maxPrefixLimit'] ?? 1)} [${String(pr['posture'] ?? 'established-stable')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'wasm-plugin-sandbox-card') {
    const plugins = Array.isArray(p['plugins']) ? p['plugins'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="wasm-plugin-sandbox-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawPl of plugins) {
      if (!rawPl || typeof rawPl !== 'object') continue;
      const pl = rawPl as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(pl['pluginName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`mem ${String(pl['memoryUsedMb'] ?? 0)}/${String(pl['memoryLimitMb'] ?? 1)}MB · traps ${String(pl['hostcallTrapCount'] ?? 0)} [${String(pl['posture'] ?? 'sandbox-healthy')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'pii-column-classification-card') {
    const columns = Array.isArray(p['columns']) ? p['columns'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="pii-column-classification-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawCol of columns) {
      if (!rawCol || typeof rawCol !== 'object') continue;
      const col = rawCol as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(col['tableColumn'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`${String(col['sensitivityClass'] ?? 'PII')} [${String(col['posture'] ?? 'masked-encrypted')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'read-replica-routing-card') {
    const replicas = Array.isArray(p['replicas']) ? p['replicas'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="read-replica-routing-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawRep of replicas) {
      if (!rawRep || typeof rawRep !== 'object') continue;
      const rep = rawRep as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(rep['replicaName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`lag ${String(rep['replayLagMs'] ?? 0)}ms/${String(rep['maxStaleReadMs'] ?? 100)}ms [${String(rep['posture'] ?? 'serving-fresh')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
