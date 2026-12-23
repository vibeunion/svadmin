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
</script>

<div
  class="surface-widget surface-span-{span} surface-partial-slot"
  role="status"
  aria-busy="true"
  data-testid="surface-partial-widget-{pw.widgetId}"
  data-partial-widget-type={pw.widgetType}
>
  <div class="surface-partial-head">
    <strong class="surface-partial-title">{pw.title}</strong>
    <span class="surface-partial-badge">{activeMessages.widgetPending}</span>
  </div>
  {#if pendingPropSlots && (pendingPropSlots.lhs === pw.ref || pendingPropSlots.widgetId === pw.widgetId)}
    <div class="surface-partial-prop-slots" data-testid="surface-pending-prop-slots">
      {#each pendingPropSlots.filledProps as filledKey (`filled:${filledKey}`)}
        <span class="surface-partial-prop-pill is-filled" data-prop-ready={filledKey}>{filledKey}</span>
      {/each}
      {#each pendingPropSlots.pendingProps as pendKey (`pend:${pendKey}`)}
        <span class="surface-partial-prop-pill is-pending surface-partial-shimmer" data-prop-pending={pendKey}>{pendKey}</span>
      {/each}
    </div>
  {/if}
  {#if pw.widgetType === 'resource-table'}
    <div class="surface-partial-table">
      {#each pw.items as col, cIdx (`col:${cIdx}`)}
        <div class="surface-partial-col" data-testid="surface-partial-col">
          <span class="surface-partial-col-label">{String(col['label'] ?? col['field'] ?? '')}</span>
          <div class="surface-pending-bar surface-partial-shimmer"></div>
        </div>
      {/each}
      <div class="surface-partial-col surface-partial-col-pending" data-testid="surface-partial-trailing-shimmer">
        <div class="surface-pending-bar surface-partial-shimmer"></div>
        <div class="surface-pending-bar surface-partial-shimmer"></div>
      </div>
    </div>
  {:else if pw.widgetType === 'surface-form'}
    <div class="surface-partial-form">
      {#each pw.items as fld, fIdx (`fld:${fIdx}`)}
        <div class="surface-partial-field" data-testid="surface-partial-field">
          <span class="surface-partial-col-label">{String(fld['label'] ?? fld['name'] ?? '')}</span>
          <div class="surface-partial-input-box"></div>
        </div>
      {/each}
      <div class="surface-partial-field" data-testid="surface-partial-trailing-shimmer">
        <div class="surface-pending-bar surface-partial-shimmer"></div>
        <div class="surface-pending-bar surface-partial-shimmer surface-partial-input-shimmer"></div>
      </div>
    </div>
  {:else if isChart}
    <div class="surface-partial-chart" data-testid="surface-partial-chart">
      {#each chartItems as item, idx (`chart:${idx}:${item.label}`)}
        <div class="surface-partial-chart-item" data-testid="surface-partial-chart-item">
          <span class="surface-partial-chart-label">{item.label}</span>
          <div class="surface-partial-chart-track">
            <div class="surface-partial-chart-bar" style="width:{item.percent}%;"></div>
          </div>
          <span class="surface-partial-chart-value">{item.value}</span>
        </div>
      {/each}
      <div class="surface-partial-chart-trailing surface-pending-bar surface-partial-shimmer" data-testid="surface-partial-trailing-shimmer"></div>
    </div>
  {:else if pw.widgetType === 'steps-progress'}
    <div class="surface-partial-steps" data-testid="surface-partial-steps">
      {#each pw.items as step, idx (`step:${idx}`)}
        <div class="surface-partial-step" data-testid="surface-partial-step">
          <span class="surface-partial-step-dot"></span>
          <span class="surface-partial-col-label">{itemLabel(step, idx)}</span>
        </div>
      {/each}
      <div class="surface-partial-step is-pending">
        <span class="surface-partial-step-dot surface-partial-shimmer"></span>
        <div class="surface-pending-bar surface-partial-shimmer"></div>
      </div>
    </div>
  {:else}
    <div class="surface-partial-cards" data-testid="surface-partial-cards">
      {#each pw.items as card, idx (`card:${idx}`)}
        <div class="surface-partial-card" data-testid="surface-partial-card">
          <span class="surface-partial-col-label">{itemLabel(card, idx)}</span>
          {#if typeof card['subtitle'] === 'string' && card['subtitle']}
            <span class="surface-partial-card-sub">{card['subtitle']}</span>
          {/if}
          <div class="surface-pending-bar surface-partial-shimmer"></div>
        </div>
      {/each}
      <div class="surface-partial-card is-pending">
        <div class="surface-pending-bar surface-partial-shimmer"></div>
        <div class="surface-pending-bar surface-partial-shimmer"></div>
      </div>
    </div>
  {/if}
</div>

<style>
  .surface-widget { grid-column: 1 / -1; min-width: 0; position: relative; }
  .surface-partial-slot { display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem 1.25rem; border: 1px dashed var(--border); border-radius: 0.625rem; background: var(--card); }
  .surface-partial-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .surface-partial-title { font-size: 0.875rem; color: var(--foreground); }
  .surface-partial-badge { font-size: 0.6875rem; padding: 0.125rem 0.5rem; border-radius: 999px; background: var(--muted); color: var(--muted-foreground); }
  .surface-partial-prop-slots { display: flex; flex-wrap: wrap; gap: 0.375rem; }
  .surface-partial-prop-pill { padding: 0.125rem 0.5rem; border-radius: 999px; border: 1px solid var(--border); font-family: ui-monospace, monospace; font-size: 0.6875rem; }
  .surface-partial-prop-pill.is-filled { border-color: var(--primary); color: var(--primary); }
  .surface-partial-prop-pill.is-pending { border-style: dashed; color: var(--muted-foreground); }
  .surface-partial-table, .surface-partial-form, .surface-partial-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); gap: 0.625rem; }
  .surface-partial-col, .surface-partial-field, .surface-partial-card { display: flex; flex-direction: column; gap: 0.375rem; padding: 0.5rem; border: 1px solid var(--border); border-radius: 0.375rem; }
  .surface-partial-card.is-pending, .surface-partial-col-pending { border-style: dashed; }
  .surface-partial-col-label { font-size: 0.75rem; font-weight: 500; color: var(--foreground); }
  .surface-partial-card-sub { font-size: 0.6875rem; color: var(--muted-foreground); }
  .surface-partial-input-box { height: 1.75rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background); }
  .surface-partial-chart { display: flex; flex-direction: column; gap: 0.5rem; }
  .surface-partial-chart-item { display: grid; grid-template-columns: minmax(4rem, 8rem) 1fr auto; align-items: center; gap: 0.5rem; font-size: 0.75rem; color: var(--foreground); }
  .surface-partial-chart-track { height: 0.75rem; border-radius: 999px; background: var(--muted); overflow: hidden; }
  .surface-partial-chart-bar { height: 100%; border-radius: 999px; background: var(--primary); transition: width 160ms ease; }
  .surface-partial-chart-value { font-variant-numeric: tabular-nums; color: var(--muted-foreground); }
  .surface-partial-chart-trailing { width: 100%; }
  .surface-partial-steps { display: flex; flex-direction: column; gap: 0.5rem; }
  .surface-partial-step { display: flex; align-items: center; gap: 0.5rem; }
  .surface-partial-step-dot { width: 0.625rem; height: 0.625rem; border-radius: 999px; background: var(--primary); }
  .surface-partial-step.is-pending .surface-partial-step-dot { background: var(--muted); }
  .surface-pending-bar { border-radius: 0.25rem; background: var(--muted, rgba(127, 127, 127, 0.14)); }
  .surface-partial-shimmer { height: 0.75rem; width: 82%; animation: surface-shimmer-pulse 1.4s ease-in-out infinite; }
  .surface-partial-input-shimmer { height: 1.75rem; width: 100%; }
  @keyframes surface-shimmer-pulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 0.95; } }
  @container svadmin-surface (min-width: 38rem) {
    .surface-span-1 { grid-column: span 1; }
    .surface-span-2 { grid-column: span 2; }
    .surface-span-3 { grid-column: span 3; }
    .surface-span-4 { grid-column: span 4; }
    .surface-span-5 { grid-column: span 5; }
    .surface-span-6 { grid-column: span 6; }
    .surface-span-7 { grid-column: span 7; }
    .surface-span-8 { grid-column: span 8; }
    .surface-span-9 { grid-column: span 9; }
    .surface-span-10 { grid-column: span 10; }
    .surface-span-11 { grid-column: span 11; }
    .surface-span-12 { grid-column: span 12; }
  }
</style>
