<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    summarizeStatusMatrixCounts,
    type KeyValueGridWidgetProps,
    type StatusMatrixWidgetProps,
  } from '../operational-matrix-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  const initialRangeVal = untrack(() => {
    if (typeof props['defaultValue'] === 'number' && Number.isFinite(props['defaultValue'])) {
      return props['defaultValue'];
    }
    if (typeof props['min'] === 'number' && Number.isFinite(props['min'])) {
      return props['min'];
    }
    return 0;
  });

  let sliderValue = $state<number>(initialRangeVal);
  let copiedCommand = $state(false);

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function toneBadgeClass(tone: unknown): string {
    if (tone === 'success') return 'bg-success/15 text-success';
    if (tone === 'warning') return 'bg-warning/15 text-warning';
    if (tone === 'danger') return 'bg-destructive/15 text-destructive';
    if (tone === 'info') return 'bg-primary/12 text-primary';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
  }

  async function copyCommandText(cmd: string): Promise<void> {
    try {
      await globalThis.navigator?.clipboard?.writeText(cmd);
    } catch {
      // Clipboard may be unavailable in headless test environments.
    }
    copiedCommand = true;
    setTimeout(() => {
      copiedCommand = false;
    }, 1200);
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'range-filter'}
  {@const label = typeof props['label'] === 'string' ? props['label'] : ''}
  {@const minVal = typeof props['min'] === 'number' && Number.isFinite(props['min']) ? props['min'] : 0}
  {@const maxVal = typeof props['max'] === 'number' && Number.isFinite(props['max']) ? props['max'] : 100}
  {@const stepVal = typeof props['step'] === 'number' && props['step'] > 0 ? props['step'] : 1}
  {@const unit = typeof props['unit'] === 'string' ? props['unit'] : ''}
  {@const badge = typeof props['badge'] === 'string' ? props['badge'] : ''}
  <section
    class="flex w-full min-w-0 flex-col gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5"
    data-surface-widget="range-filter"
    data-widget-id={widgetId}
    data-testid="surface-range-filter"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-1.5">
        <span class="text-xs font-semibold text-foreground">{label}</span>
        {#if badge}
          <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {badge}
          </span>
        {/if}
      </div>
      <output
        class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground"
        data-testid="surface-range-value"
      >
        {sliderValue}{unit}
      </output>
    </div>
    <div class="flex items-center gap-2.5">
      <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{minVal}{unit}</span>
      <input
        type="range"
        aria-label={label}
        data-testid="surface-range-input"
        min={minVal}
        max={maxVal}
        step={stepVal}
        value={sliderValue}
        class="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--primary)]"
        oninput={(event) => {
          const next = Number((event.currentTarget as HTMLInputElement).value);
          sliderValue = next;
          emitParam(props['param'], next);
        }}
      />
      <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{maxVal}{unit}</span>
    </div>
  </section>
{:else if widgetType === 'key-value-grid'}
  {@const cols = typeof props['columns'] === 'number' ? Math.max(1, Math.min(4, Math.trunc(props['columns']))) : 2}
  {@const rawItems = (Array.isArray(props['items']) ? props['items'] : []) as KeyValueGridWidgetProps['items']}
  {@const gridClass =
    cols === 1
      ? 'grid-cols-1'
      : cols === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : cols === 4
          ? 'grid-cols-2 sm:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2'}
  <section
    class="flex w-full min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5"
    data-surface-widget="key-value-grid"
    data-widget-id={widgetId}
    data-testid="surface-key-value-grid"
  >
    <header class="flex items-center justify-between gap-2">
      <h3 class="m-0 text-xs font-semibold text-foreground">{title}</h3>
      <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{rawItems.length} fields</span>
    </header>
    <dl class="m-0 grid gap-2 {gridClass}">
      {#each rawItems as item, idx (`${item.key}:${idx}`)}
        <div
          class="flex min-w-0 flex-col gap-1 rounded-[2px] border border-border/70 bg-[var(--svadmin-fill-1,var(--muted))] px-2.5 py-2"
          data-testid="surface-kv-cell"
        >
          <div class="flex items-center justify-between gap-1.5">
            <dt class="truncate text-[11px] font-medium text-muted-foreground">{item.key}</dt>
            {#if item.badge}
              <span class="shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {toneBadgeClass(item.tone)}">
                {item.badge}
              </span>
            {/if}
          </div>
          <dd class="m-0 break-words text-xs font-medium text-foreground {item.mono ? 'font-mono tabular-nums' : ''}">
            {item.value || '—'}
          </dd>
        </div>
      {/each}
    </dl>
  </section>
{:else if widgetType === 'status-matrix'}
  {@const cols = (Array.isArray(props['columns']) ? props['columns'] : []) as readonly string[]}
  {@const rows = (Array.isArray(props['rows']) ? props['rows'] : []) as StatusMatrixWidgetProps['rows']}
  {@const summary = summarizeStatusMatrixCounts(rows)}
  <section
    class="flex w-full min-w-0 flex-col overflow-hidden rounded-[4px] border border-border bg-card"
    data-surface-widget="status-matrix"
    data-widget-id={widgetId}
    data-testid="surface-status-matrix"
  >
    <header class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-3.5 py-2">
      <h3 class="m-0 text-xs font-semibold text-foreground">{title}</h3>
      <div class="flex flex-wrap items-center gap-1.5 text-[10px] font-medium tabular-nums" data-testid="surface-status-matrix-summary">
        {#if summary.healthy > 0}
          <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.healthy} OK</span>
        {/if}
        {#if summary.warning > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.warning} Warn</span>
        {/if}
        {#if summary.danger > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.danger} Alert</span>
        {/if}
      </div>
    </header>
    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-[var(--svadmin-fill-1,var(--muted))]">
            <th class="px-3 py-2 text-start text-[11px] font-medium text-muted-foreground">Service</th>
            {#each cols as col, cIdx (`col:${cIdx}`)}
              <th class="px-2.5 py-2 text-center font-mono text-[11px] font-medium text-muted-foreground">{col}</th>
            {/each}
          </tr>
        </thead>
        <tbody class="divide-y divide-border/70">
          {#each rows as row, rIdx (`row:${rIdx}:${row.label}`)}
            <tr class="transition-colors hover:bg-[var(--svadmin-fill-1,var(--muted))]">
              <td class="px-3 py-2 font-medium text-foreground">{row.label}</td>
              {#each cols as _col, cIdx (`cell:${rIdx}:${cIdx}`)}
                {@const cell = row.cells[cIdx]}
                <td class="px-2.5 py-1.5 text-center">
                  {#if cell}
                    <span
                      class="inline-flex min-w-12 items-center justify-center rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums {toneBadgeClass(cell.tone)}"
                      data-matrix-tone={cell.tone ?? 'neutral'}
                    >
                      {cell.text}
                    </span>
                  {:else}
                    <span class="text-muted-foreground">—</span>
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'command-snippet'}
  {@const command = typeof props['command'] === 'string' ? props['command'] : ''}
  {@const shell = typeof props['shell'] === 'string' ? props['shell'] : 'sh'}
  {@const badge = typeof props['badge'] === 'string' ? props['badge'] : ''}
  {@const warning = typeof props['warning'] === 'string' ? props['warning'] : ''}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = Boolean(actionLabel && typeof props['actionParam'] === 'string' && props['actionParam'].length > 0)}
  <section
    class="flex w-full min-w-0 flex-col gap-2 rounded-[4px] border border-border bg-card p-3.5"
    data-surface-widget="command-snippet"
    data-widget-id={widgetId}
    data-testid="surface-command-snippet"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-1.5">
        {#if title}
          <h3 class="m-0 truncate text-xs font-semibold text-foreground">{title}</h3>
        {/if}
        <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {shell}
        </span>
        {#if badge}
          <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">
            {badge}
          </span>
        {/if}
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          data-testid="surface-command-copy"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))]"
          onclick={() => void copyCommandText(command)}
        >
          {copiedCommand ? 'Copied' : 'Copy'}
        </button>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-command-action"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => {
              const rawVal = props['actionValue'];
              const val =
                typeof rawVal === 'string' || typeof rawVal === 'number' || typeof rawVal === 'boolean'
                  ? rawVal
                  : command;
              emitParam(props['actionParam'], val);
            }}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    {#if warning}
      <div
        class="rounded-[2px] bg-warning/15 px-2.5 py-1.5 text-[11px] font-medium text-warning"
        role="note"
        data-testid="surface-command-warning"
      >
        {warning}
      </div>
    {/if}
    <pre
      class="m-0 overflow-x-auto rounded-[2px] border border-border/70 bg-[var(--svadmin-fill-2,var(--muted))] px-3 py-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-foreground"
      data-testid="surface-command-code"
    ><code>{command}</code></pre>
  </section>
{/if}
