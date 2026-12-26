/**
 * Zero-`<style>` Svelte 5 codegen emitters for Horizon-50 Surface widgets.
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

export function renderEbpfJwksClickhouseTemporalWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'ebpf-probe-overhead-card') {
    const probes = Array.isArray(p['probes']) ? p['probes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="ebpf-probe-overhead-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawP of probes) {
      if (!rawP || typeof rawP !== 'object') continue;
      const pr = rawP as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(pr['probeName'] ?? '')} (${String(pr['hookPoint'] ?? '')})`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`CPU ${String(pr['cpuOverheadPct'] ?? 0)}% · drop ${String(pr['ringbufDropPct'] ?? 0)}%`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'oidc-jwk-keyset-rotation-card') {
    const keys = Array.isArray(p['keys']) ? p['keys'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="oidc-jwk-keyset-rotation-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawK of keys) {
      if (!rawK || typeof rawK !== 'object') continue;
      const k = rawK as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(`${String(k['kid'] ?? '')} [${String(k['alg'] ?? 'ES256')}]`)}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`age ${String(k['ageDays'] ?? 0)}d/${String(k['maxAgeDays'] ?? 90)}d [${String(k['posture'] ?? 'dual-key-healthy')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'clickhouse-merge-part-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="clickhouse-merge-part-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawT of tables) {
      if (!rawT || typeof rawT !== 'object') continue;
      const tb = rawT as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(tb['tableName'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`parts ${String(tb['activeParts'] ?? 0)}/${String(tb['throttleThresholdParts'] ?? 300)} [${String(tb['posture'] ?? 'compaction-optimal')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'temporal-workflow-dlq-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="temporal-workflow-dlq-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawQ of queues) {
      if (!rawQ || typeof rawQ !== 'object') continue;
      const q = rawQ as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(q['taskQueue'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`stuck ${String(q['stuckWorkflows'] ?? 0)} · nonDet ${String(q['nonDetErrors'] ?? 0)} [${String(q['posture'] ?? 'deterministic-clean')}]`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
