<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { PieChartWidgetProps } from '../rich-definitions.js';
  import type { JsonObject } from '../types.js';

  let { widgetId, props, data, messages, onSelectRecord }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as PieChartWidgetProps);

  const PALETTE = [
    'var(--primary, #165dff)',
    'var(--success, #00b42a)',
    'var(--warning, #ff7d00)',
    'var(--info, #14c9c9)',
    'var(--destructive, #f53f3f)',
    '#722ed1',
  ] as const;

  interface PieSlice {
    readonly label: string;
    readonly value: number;
    readonly ratio: number;
    readonly percentText: string;
    readonly fill: string;
    readonly dashArray: string;
    readonly dashOffset: number;
  }

  const circumference = 2 * Math.PI * 36;

  const slices = $derived.by<readonly PieSlice[]>(() => {
    if (data.status !== 'ready' || !Array.isArray(data.value)) return [];
    const entries: Array<{ label: string; value: number }> = [];
    let total = 0;
    for (const raw of data.value) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const rec = raw as JsonObject;
      const rawVal = rec[typed.valueField];
      const numeric = typeof rawVal === 'number' && Number.isFinite(rawVal) ? Math.max(0, rawVal) : 0;
      if (numeric <= 0) continue;
      const rawLabel = rec[typed.labelField];
      const label = rawLabel === null || rawLabel === undefined ? '—' : String(rawLabel);
      entries.push({ label, value: numeric });
      total += numeric;
    }
    if (total <= 0) return [];
    let cumulative = 0;
    return entries.map((entry, idx) => {
      const ratio = entry.value / total;
      const arcLen = ratio * circumference;
      const dashOffset = -cumulative * circumference;
      cumulative += ratio;
      return {
        label: entry.label,
        value: entry.value,
        ratio,
        percentText: `${Math.round(ratio * 100)}%`,
        fill: PALETTE[idx % PALETTE.length] ?? PALETTE[0],
        dashArray: `${arcLen} ${Math.max(0, circumference - arcLen)}`,
        dashOffset,
      };
    });
  });

  function selectSlice(slice: PieSlice): void {
    onSelectRecord?.({
      [typed.labelField]: slice.label,
      [typed.valueField]: slice.value,
    });
  }
</script>

<div class="svadmin-surface-pie" data-surface-widget="pie-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-pie__title">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-pie__status" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-pie__error" role="alert">{data.error.message}</p>
  {:else if slices.length === 0}
    <p class="svadmin-surface-pie__status">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else}
    <div class="svadmin-surface-pie__body">
      <svg viewBox="0 0 100 100" class="svadmin-surface-pie__svg" role="img" aria-label={typed.title}>
        {#each slices as slice (slice.label)}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <circle
            cx="50"
            cy="50"
            r="36"
            fill="transparent"
            stroke={slice.fill}
            stroke-width={typed.donut !== false ? '16' : '36'}
            stroke-dasharray={slice.dashArray}
            stroke-dashoffset={slice.dashOffset}
            transform="rotate(-90 50 50)"
            data-pie-arc={slice.label}
            style:cursor={onSelectRecord ? 'pointer' : undefined}
            onclick={onSelectRecord ? () => selectSlice(slice) : undefined}
          />
        {/each}
      </svg>
      {#if typed.showLegend !== false}
        <div class="svadmin-surface-pie__legend">
          {#each slices as slice (slice.label)}
            {#if onSelectRecord}
              <button
                type="button"
                class="svadmin-surface-pie__legend-btn"
                data-pie-slice={slice.label}
                onclick={() => selectSlice(slice)}
              >
                <span class="svadmin-surface-pie__swatch" style="background:{slice.fill};"></span>
                <span class="svadmin-surface-pie__label">{slice.label}</span>
                <span class="svadmin-surface-pie__val">{slice.value} ({slice.percentText})</span>
              </button>
            {:else}
              <div class="svadmin-surface-pie__legend-row" data-pie-slice={slice.label}>
                <span class="svadmin-surface-pie__swatch" style="background:{slice.fill};"></span>
                <span class="svadmin-surface-pie__label">{slice.label}</span>
                <span class="svadmin-surface-pie__val">{slice.value} ({slice.percentText})</span>
              </div>
            {/if}
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .svadmin-surface-pie {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
  }
  .svadmin-surface-pie__title {
    margin: 0 0 0.75rem;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-pie__body {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
  }
  .svadmin-surface-pie__svg {
    width: 7.5rem;
    height: 7.5rem;
    flex-shrink: 0;
  }
  .svadmin-surface-pie__legend {
    display: flex;
    flex: 1;
    min-width: 10rem;
    flex-direction: column;
    gap: 0.375rem;
  }
  .svadmin-surface-pie__legend-row,
  .svadmin-surface-pie__legend-btn {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.5rem;
    border: 1px solid transparent;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--foreground);
    font-size: 0.75rem;
    text-align: start;
  }
  .svadmin-surface-pie__legend-btn { cursor: pointer; }
  .svadmin-surface-pie__legend-btn:hover {
    border-color: var(--border);
    background: var(--muted);
  }
  .svadmin-surface-pie__swatch {
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 9999px;
    flex-shrink: 0;
  }
  .svadmin-surface-pie__label { flex: 1; font-weight: 500; }
  .svadmin-surface-pie__val { color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
  .svadmin-surface-pie__status { margin: 0; color: var(--muted-foreground); font-size: 0.8125rem; }
  .svadmin-surface-pie__error { margin: 0; color: var(--destructive); font-size: 0.8125rem; }
</style>
