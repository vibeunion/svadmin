<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { PieChartWidgetProps } from '../rich-definitions.js';
  import type { JsonObject } from '../types.js';

  let { widgetId, props, data, messages, onSelectRecord }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as PieChartWidgetProps);

  const PALETTE = [
    'var(--primary)',
    'var(--success)',
    'var(--warning)',
    'var(--info)',
    'var(--destructive)',
    'var(--chart-5, var(--accent-foreground))',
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

<div class="svadmin-surface-pie rounded-[4px] border border-border bg-card p-4" data-surface-widget="pie-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-pie__title mt-0 mb-3 text-[15px] font-semibold text-foreground">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-pie__status m-0 text-[13px] text-muted-foreground" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-pie__error m-0 text-[13px] text-destructive" role="alert">{data.error.message}</p>
  {:else if slices.length === 0}
    <p class="svadmin-surface-pie__status m-0 text-[13px] text-muted-foreground">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else}
    <div class="svadmin-surface-pie__body flex flex-wrap items-center gap-4">
      <svg viewBox="0 0 100 100" class="svadmin-surface-pie__svg size-30 shrink-0" role="img" aria-label={typed.title}>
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
        <div class="svadmin-surface-pie__legend flex min-w-40 flex-1 flex-col gap-1.5">
          {#each slices as slice (slice.label)}
            {#if onSelectRecord}
              <button
                type="button"
                class="svadmin-surface-pie__legend-btn flex w-full cursor-pointer items-center gap-2 rounded-[2px] border border-transparent bg-transparent px-2 py-1 text-start text-xs text-foreground hover:border-border hover:bg-muted"
                data-pie-slice={slice.label}
                onclick={() => selectSlice(slice)}
              >
                <span class="svadmin-surface-pie__swatch size-2.5 shrink-0 rounded-full" style="background:{slice.fill};"></span>
                <span class="svadmin-surface-pie__label flex-1 font-medium">{slice.label}</span>
                <span class="svadmin-surface-pie__val tabular-nums text-muted-foreground">{slice.value} ({slice.percentText})</span>
              </button>
            {:else}
              <div class="svadmin-surface-pie__legend-row flex w-full items-center gap-2 rounded-[2px] border border-transparent px-2 py-1 text-start text-xs text-foreground" data-pie-slice={slice.label}>
                <span class="svadmin-surface-pie__swatch size-2.5 shrink-0 rounded-full" style="background:{slice.fill};"></span>
                <span class="svadmin-surface-pie__label flex-1 font-medium">{slice.label}</span>
                <span class="svadmin-surface-pie__val tabular-nums text-muted-foreground">{slice.value} ({slice.percentText})</span>
              </div>
            {/if}
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>
