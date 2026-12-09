<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import { cn, observeChartWidth } from './chart-utils.js';
  import { chartMessages } from './chart-i18n.js';
  import {
    getChartConfigResolver,
    resolveChartSeriesColor,
    sanitizeChartCssKey,
    type ChartConfig,
  } from './chart-config.js';
  import type { ChartDir } from './chart-core-helpers.js';

  export interface ChartLegendItem {
    value?: string | undefined;
    dataKey?: string | undefined;
    color?: string | undefined;
    inactive?: boolean | undefined;
  }

  interface Props {
    payload?: ChartLegendItem[] | undefined;
    config?: ChartConfig | undefined;
    verticalAlign?: 'top' | 'bottom' | undefined;
    position?: 'top' | 'bottom' | 'left' | 'right' | undefined;
    nameKey?: string | undefined;
    hideIcon?: boolean | undefined;
    hiddenKeys?: ReadonlySet<string> | readonly string[] | undefined;
    onToggle?: ((key: string) => void) | undefined;
    onSolo?: ((key: string) => void) | undefined;
    onInvert?: (() => void) | undefined;
    paginate?: boolean | 'auto' | undefined;
    maxRows?: number | undefined;
    maxItemsPerPage?: number | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    class?: string | undefined;
  }

  let {
    payload,
    config: configProp,
    verticalAlign = 'bottom',
    position,
    nameKey,
    hideIcon = false,
    hiddenKeys,
    onToggle,
    onSolo,
    onInvert,
    paginate = 'auto',
    maxRows = 2,
    maxItemsPerPage,
    locale,
    dir,
    class: className = '',
  }: Props = $props();

  // 组件初始化阶段同步捕获上下文引用，避免在 $derived 中调用 getContext 触发 Svelte 5 lifecycle_outside_component
  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));

  let legendEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let currentPage = $state(0);

  $effect(() => {
    if (!legendEl) return;
    return observeChartWidth(legendEl, (w) => {
      measuredWidth = w;
    });
  });

  const hiddenSet = $derived.by(() => {
    if (!hiddenKeys) return new Set<string>();
    return hiddenKeys instanceof Set ? hiddenKeys : new Set(hiddenKeys);
  });

  const items = $derived.by<ChartLegendItem[]>(() => {
    if (payload && payload.length > 0) return payload;
    if (!config) return [];
    return Object.entries(config).map(([key, entry]) => ({
      dataKey: key,
      value: entry.label ?? key,
      color: resolveChartSeriesColor(config, key),
    }));
  });

  const pageSize = $derived.by(() => {
    if (items.length === 0) return 0;
    if (maxItemsPerPage !== undefined && maxItemsPerPage > 0) {
      return Math.max(1, Math.trunc(maxItemsPerPage));
    }
    if (paginate === false) return items.length;
    const rows = Math.max(1, Math.trunc(maxRows));
    if (measuredWidth > 0) {
      const perRow = Math.max(1, Math.floor(measuredWidth / 108));
      const capacity = Math.max(1, perRow * rows);
      if (paginate === true || items.length > capacity) {
        return capacity;
      }
      return items.length;
    }
    if (paginate === true) return Math.max(2, rows * 4);
    return items.length > 12 ? Math.max(4, rows * 4) : items.length;
  });

  const totalPages = $derived(pageSize > 0 ? Math.max(1, Math.ceil(items.length / pageSize)) : 1);
  const safePage = $derived(Math.max(0, Math.min(currentPage, totalPages - 1)));
  const pagedItems = $derived(
    totalPages > 1
      ? items.slice(safePage * pageSize, (safePage + 1) * pageSize)
      : items,
  );

  function resolveKey(item: ChartLegendItem, idx: number): string {
    if (nameKey && item.dataKey) return item.dataKey;
    return item.dataKey ?? item.value ?? `series-${idx}`;
  }

  function isSnippetIcon(icon: Component<Record<string, unknown>> | Snippet | undefined): icon is Snippet {
    return typeof icon === 'function' && icon.length === 1;
  }

  const effectivePosition = $derived(position ?? verticalAlign);
  const isVerticalLayout = $derived(effectivePosition === 'left' || effectivePosition === 'right');

  function handleSolo(targetKey: string): void {
    if (onSolo) {
      onSolo(targetKey);
      return;
    }
    if (!onToggle || items.length <= 1) return;
    const allKeys = items.map((item, i) => resolveKey(item, i));
    const othersHidden = allKeys.every((k) => k === targetKey || hiddenSet.has(k));
    if (othersHidden) {
      // 取消独显：恢复所有隐藏系列
      for (const k of allKeys) {
        if (hiddenSet.has(k)) onToggle(k);
      }
    } else {
      // 独显目标系列：隐藏其它系列、确保目标系列可见
      if (hiddenSet.has(targetKey)) onToggle(targetKey);
      for (const k of allKeys) {
        if (k !== targetKey && !hiddenSet.has(k)) onToggle(k);
      }
    }
  }

  function handleInvert(): void {
    if (onInvert) {
      onInvert();
      return;
    }
    if (!onToggle) return;
    const allKeys = items.map((item, i) => resolveKey(item, i));
    for (const k of allKeys) {
      onToggle(k);
    }
  }

  function handleItemClick(event: MouseEvent, key: string): void {
    if (event.shiftKey) {
      event.preventDefault();
      handleSolo(key);
      return;
    }
    if (event.altKey) {
      event.preventDefault();
      handleInvert();
      return;
    }
    onToggle?.(key);
  }
</script>

{#if items.length > 0}
  <div
    bind:this={legendEl}
    data-slot="chart-legend-content"
    data-svadmin-component="ChartLegendContent"
    data-vertical-align={verticalAlign}
    data-position={effectivePosition}
    data-chart-legend
    {dir}
    class={cn(
      'flex flex-wrap gap-x-3 gap-y-1.5 text-xs',
      isVerticalLayout ? 'flex-col items-start' : 'items-center justify-center',
      effectivePosition === 'top' ? 'pb-2' : effectivePosition === 'bottom' ? 'pt-2' : '',
      className,
    )}
  >
    {#each pagedItems as item, idx (resolveKey(item, safePage * Math.max(1, pageSize) + idx) + '-' + idx)}
      {@const globalIdx = safePage * Math.max(1, pageSize) + idx}
      {@const key = resolveKey(item, globalIdx)}
      {@const entry = config?.[key]}
      {@const label = entry?.label ?? item.value ?? key}
      {@const swatch = item.color ?? (entry ? `var(--color-${sanitizeChartCssKey(key)}, ${entry.color ?? entry.theme?.light ?? 'var(--primary)'})` : resolveChartSeriesColor(config, key, globalIdx))}
      {@const isHidden = Boolean(item.inactive || hiddenSet.has(key))}
      {#if onToggle || onSolo || onInvert}
        <button
          type="button"
          aria-pressed={!isHidden}
          data-legend-item={key}
          class={cn(
            'inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity',
            isHidden ? 'opacity-40 line-through' : 'hover:bg-muted',
          )}
          onclick={(e) => handleItemClick(e, key)}
          ondblclick={() => handleSolo(key)}
        >
          {#if !hideIcon}
            {#if entry?.icon}
              {#if isSnippetIcon(entry.icon)}
                {@render entry.icon()}
              {:else}
                {@const IconComp = entry.icon}
                <IconComp class="h-3 w-3 shrink-0" />
              {/if}
            {:else}
              <span class="h-2.5 w-2.5 shrink-0 rounded-[2px]" style:background-color={swatch} aria-hidden="true"></span>
            {/if}
          {/if}
          <span>{label}</span>
        </button>
      {:else}
        <div class={cn('inline-flex items-center gap-1.5', isHidden && 'opacity-40 line-through')} data-legend-item={key}>
          {#if !hideIcon}
            {#if entry?.icon}
              {#if isSnippetIcon(entry.icon)}
                {@render entry.icon()}
              {:else}
                {@const IconComp = entry.icon}
                <IconComp class="h-3 w-3 shrink-0" />
              {/if}
            {:else}
              <span class="h-2.5 w-2.5 shrink-0 rounded-[2px]" style:background-color={swatch} aria-hidden="true"></span>
            {/if}
          {/if}
          <span class="text-muted-foreground">{label}</span>
        </div>
      {/if}
    {/each}
    {#if totalPages > 1}
      <div class="inline-flex items-center gap-1 text-[11px] text-muted-foreground" data-legend-pagination>
        <button
          type="button"
          data-legend-prev
          disabled={safePage <= 0}
          aria-label={msg.panLeft}
          class="rounded border border-border px-1.5 py-0.5 hover:bg-muted disabled:opacity-40"
          onclick={() => { currentPage = Math.max(0, safePage - 1); }}
        >
          ‹
        </button>
        <span class="tabular-nums">{safePage + 1}/{totalPages}</span>
        <button
          type="button"
          data-legend-next
          disabled={safePage >= totalPages - 1}
          aria-label={msg.panRight}
          class="rounded border border-border px-1.5 py-0.5 hover:bg-muted disabled:opacity-40"
          onclick={() => { currentPage = Math.min(totalPages - 1, safePage + 1); }}
        >
          ›
        </button>
      </div>
    {/if}
  </div>
{/if}
