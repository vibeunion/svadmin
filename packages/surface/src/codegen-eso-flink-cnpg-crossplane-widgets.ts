/**
 * Zero-style-block Svelte 5 codegen emitters for Horizon-67 Surface widgets.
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

export function renderEsoFlinkCnpgCrossplaneWidgetMarkup(
  widget: SurfaceWidgetNode,
  innerIndent: string,
  title: string,
): string[] | null {
  const p = widget.props ?? {};

  if (widget.type === 'external-secrets-sync-drift-card') {
    const secrets = Array.isArray(p['secrets']) ? p['secrets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="external-secrets-sync-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of secrets) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['namespaceSecretStore'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`age ${String(it['staleSecretAgeMin'] ?? 0)}m · fail ${String(it['failedSyncAttempts'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'flink-rocksdb-savepoint-barrier-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="flink-rocksdb-savepoint-barrier-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of pipelines) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['jobOperatorPipeline'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`bp ${String(it['backpressureRatioPct'] ?? 0)}% · ckptFail ${String(it['failedCheckpoints'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'cnpg-wal-archive-quorum-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="cnpg-wal-archive-quorum-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of clusters) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['clusterPrimaryStandby'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`sync ${String(it['syncStandbysReady'] ?? 0)} · wal ${String(it['walArchiveBacklogFiles'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  if (widget.type === 'crossplane-composition-drift-card') {
    const comps = Array.isArray(p['compositions']) ? p['compositions'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="crossplane-composition-drift-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5 text-xs">`,
    ];
    for (const rawItem of comps) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="flex items-center justify-between gap-2 rounded-[2px] border border-border px-2.5 py-1.5"><span class="font-mono font-medium">${escapeSvelteText(String(it['claimCompositionTarget'] ?? ''))}</span><span class="font-mono text-muted-foreground">${escapeSvelteText(`mrDrift ${String(it['driftedManagedResources'] ?? 0)} · apiErr ${String(it['providerApiErrors'] ?? 0)}`)}</span></li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }

  return null;
}
