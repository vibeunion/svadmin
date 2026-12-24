<script lang="ts">
  import type { SurfaceMessages } from '../localization.js';
  import type { PendingWidgetPropSlotsSnapshot } from '../openui-telemetry-canvas.js';
  import type { JsonObject } from '../types.js';
  import type { PartialStreamingWidgetSnapshot } from '../streaming-partial.js';

  let {
    pw,
    span,
    pendingPropSlots,
    activeMessages,
  }: {
    readonly pw: PartialStreamingWidgetSnapshot;
    readonly span: number;
    readonly pendingPropSlots?: PendingWidgetPropSlotsSnapshot | null;
    readonly activeMessages: SurfaceMessages;
  } = $props();

  const SPAN_CONTAINER_CLASSES: Readonly<Record<number, string>> = {
    1: '@min-[38rem]/svadmin-surface:col-span-1',
    2: '@min-[38rem]/svadmin-surface:col-span-2',
    3: '@min-[38rem]/svadmin-surface:col-span-3',
    4: '@min-[38rem]/svadmin-surface:col-span-4',
    5: '@min-[38rem]/svadmin-surface:col-span-5',
    6: '@min-[38rem]/svadmin-surface:col-span-6',
    7: '@min-[38rem]/svadmin-surface:col-span-7',
    8: '@min-[38rem]/svadmin-surface:col-span-8',
    9: '@min-[38rem]/svadmin-surface:col-span-9',
    10: '@min-[38rem]/svadmin-surface:col-span-10',
    11: '@min-[38rem]/svadmin-surface:col-span-11',
    12: '@min-[38rem]/svadmin-surface:col-span-12',
  };

  function itemLabel(item: JsonObject, index: number): string {
    const candidate =
      item['label'] ??
      item['x'] ??
      item['title'] ??
      item['name'] ??
      item['key'] ??
      item['field'] ??
      item['id'];
    return candidate === undefined || candidate === null || candidate === ''
      ? `#${index + 1}`
      : String(candidate);
  }

  function itemValue(item: JsonObject): number {
    const candidate = item['value'] ?? item['y'] ?? item['amount'] ?? item['count'] ?? 0;
    const num = typeof candidate === 'number' ? candidate : Number(candidate);
    return Number.isFinite(num) ? num : 0;
  }

  const chartItems = $derived.by(() => {
    const mapped = pw.items.map((item, index) => ({
      label: itemLabel(item, index),
      value: itemValue(item),
    }));
    const max = Math.max(1, ...mapped.map((entry) => Math.abs(entry.value)));
    return mapped.map((entry) => ({ ...entry, percent: Math.max(6, Math.round((Math.abs(entry.value) / max) * 100)) }));
  });

  const isChart = $derived(
    pw.widgetType === 'bar-chart' ||
      pw.widgetType === 'line-chart' ||
      pw.widgetType === 'area-chart' ||
      pw.widgetType === 'pie-chart',
  );
  const spanClass = $derived(SPAN_CONTAINER_CLASSES[span] ?? '@min-[38rem]/svadmin-surface:col-span-12');
</script>

<div
  class="surface-widget surface-span-{span} surface-partial-slot relative col-span-full flex min-w-0 flex-col gap-3 rounded-[4px] border border-dashed border-border bg-card px-5 py-4 {spanClass}"
  role="status"
  aria-busy="true"
  data-testid="surface-partial-widget-{pw.widgetId}"
  data-partial-widget-type={pw.widgetType}
>
  <div class="surface-partial-head flex items-center justify-between gap-2">
    <strong class="surface-partial-title text-sm text-foreground">{pw.title}</strong>
    <span class="surface-partial-badge rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{activeMessages.widgetPending}</span>
  </div>
  {#if pendingPropSlots && (pendingPropSlots.lhs === pw.ref || pendingPropSlots.widgetId === pw.widgetId)}
    <div class="surface-partial-prop-slots flex flex-wrap gap-1.5" data-testid="surface-pending-prop-slots">
      {#each pendingPropSlots.filledProps as filledKey (`filled:${filledKey}`)}
        <span class="surface-partial-prop-pill is-filled rounded-full border border-primary px-2 py-0.5 font-mono text-[11px] text-primary" data-prop-ready={filledKey}>{filledKey}</span>
      {/each}
      {#each pendingPropSlots.pendingProps as pendKey (`pend:${pendKey}`)}
        <span class="surface-partial-prop-pill is-pending surface-partial-shimmer animate-pulse rounded-full border border-dashed border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground" data-prop-pending={pendKey}>{pendKey}</span>
      {/each}
    </div>
  {/if}
  {#if pw.widgetType === 'resource-table'}
    <div class="surface-partial-table grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2.5">
      {#each pw.items as col, cIdx (`col:${cIdx}`)}
        <div class="surface-partial-col flex flex-col gap-1.5 rounded-[2px] border border-border p-2" data-testid="surface-partial-col">
          <span class="surface-partial-col-label text-xs font-medium text-foreground">{String(col['label'] ?? col['field'] ?? '')}</span>
          <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
        </div>
      {/each}
      <div class="surface-partial-col surface-partial-col-pending flex flex-col gap-1.5 rounded-[2px] border border-dashed border-border p-2" data-testid="surface-partial-trailing-shimmer">
        <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
        <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
      </div>
    </div>
  {:else if pw.widgetType === 'surface-form'}
    <div class="surface-partial-form grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2.5">
      {#each pw.items as fld, fIdx (`fld:${fIdx}`)}
        <div class="surface-partial-field flex flex-col gap-1.5 rounded-[2px] border border-border p-2" data-testid="surface-partial-field">
          <span class="surface-partial-col-label text-xs font-medium text-foreground">{String(fld['label'] ?? fld['name'] ?? '')}</span>
          <div class="surface-partial-input-box h-7 rounded-[2px] border border-border bg-background"></div>
        </div>
      {/each}
      <div class="surface-partial-field flex flex-col gap-1.5 rounded-[2px] border border-border p-2" data-testid="surface-partial-trailing-shimmer">
        <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
        <div class="surface-pending-bar surface-partial-shimmer surface-partial-input-shimmer h-7 w-full animate-pulse rounded-[2px] bg-muted"></div>
      </div>
    </div>
  {:else if isChart}
    <div class="surface-partial-chart flex flex-col gap-2" data-testid="surface-partial-chart">
      {#each chartItems as item, idx (`chart:${idx}:${item.label}`)}
        <div class="surface-partial-chart-item grid grid-cols-[minmax(4rem,8rem)_1fr_auto] items-center gap-2 text-xs text-foreground" data-testid="surface-partial-chart-item">
          <span class="surface-partial-chart-label truncate">{item.label}</span>
          <div class="surface-partial-chart-track h-3 overflow-hidden rounded-full bg-muted">
            <div class="surface-partial-chart-bar h-full rounded-full bg-primary transition-[width] duration-150" style="width:{item.percent}%;"></div>
          </div>
          <span class="surface-partial-chart-value tabular-nums text-muted-foreground">{item.value}</span>
        </div>
      {/each}
      <div class="surface-partial-chart-trailing surface-pending-bar surface-partial-shimmer h-3 w-full animate-pulse rounded-[2px] bg-muted" data-testid="surface-partial-trailing-shimmer"></div>
    </div>
  {:else if pw.widgetType === 'steps-progress'}
    <div class="surface-partial-steps flex flex-col gap-2" data-testid="surface-partial-steps">
      {#each pw.items as step, idx (`step:${idx}`)}
        <div class="surface-partial-step flex items-center gap-2" data-testid="surface-partial-step">
          <span class="surface-partial-step-dot size-2.5 rounded-full bg-primary"></span>
          <span class="surface-partial-col-label text-xs font-medium text-foreground">{itemLabel(step, idx)}</span>
        </div>
      {/each}
      <div class="surface-partial-step is-pending flex items-center gap-2">
        <span class="surface-partial-step-dot surface-partial-shimmer size-2.5 animate-pulse rounded-full bg-muted"></span>
        <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
      </div>
    </div>
  {:else}
    <div class="surface-partial-cards grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2.5" data-testid="surface-partial-cards">
      {#each pw.items as card, idx (`card:${idx}`)}
        <div class="surface-partial-card flex flex-col gap-1.5 rounded-[2px] border border-border p-2" data-testid="surface-partial-card">
          <span class="surface-partial-col-label text-xs font-medium text-foreground">{itemLabel(card, idx)}</span>
          {#if typeof card['subtitle'] === 'string' && card['subtitle']}
            <span class="surface-partial-card-sub text-[11px] text-muted-foreground">{card['subtitle']}</span>
          {/if}
          <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
        </div>
      {/each}
      <div class="surface-partial-card is-pending flex flex-col gap-1.5 rounded-[2px] border border-dashed border-border p-2">
        <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
        <div class="surface-pending-bar surface-partial-shimmer h-3 w-4/5 animate-pulse rounded-[2px] bg-muted"></div>
      </div>
    </div>
  {/if}
</div>
