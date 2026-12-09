<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';

  export interface StatisticTrendItem {
    /** Label of the trend (e.g. '周同比', '日环比') */
    label?: string;
    /** Trend value (e.g. '12.5%', 18.2) */
    value: string | number;
    /** Trend direction */
    direction: 'up' | 'down';
  }

  export type StatisticStatus = 'success' | 'processing' | 'default' | 'error' | 'warning';

  export interface StatisticConfig {
    title?: string | Snippet | undefined;
    value?: string | number | undefined;
    prefix?: string | undefined;
    suffix?: string | undefined;
    precision?: number | undefined;
    tip?: string | undefined;
    tooltip?: string | undefined;
    status?: StatisticStatus | undefined;
    icon?: Snippet | undefined;
  }

  export interface StatisticCardProps {
    /** Card title */
    title?: string | Snippet;
    /** Tooltip explanation text */
    tip?: string;
    /** Tooltip alias */
    tooltip?: string;
    /** Main numerical value */
    value?: string | number;
    /** Prefix symbol (e.g. '¥', '$') */
    prefix?: string;
    /** Suffix symbol (e.g. '%', '人', '单') */
    suffix?: string;
    /** Decimal precision */
    precision?: number;
    /** Status indicator dot */
    status?: StatisticStatus;
    /** Optional decorative icon slot */
    icon?: Snippet;
    /** Optional nested statistic config object (Ant Pro compat) */
    statistic?: StatisticConfig;
    /** Optional inline operation slot or text */
    operation?: Snippet | string;
    /** Loading state */
    loading?: boolean;
    /** Array of trend comparisons (e.g. YoY / MoM) */
    trends?: StatisticTrendItem[];
    /** Custom extra action in header */
    extra?: Snippet;
    /** Embedded chart or sparkline slot */
    chart?: Snippet;
    /** Placement of chart relative to main metric */
    chartPlacement?: 'left' | 'right' | 'bottom' | undefined;
    /** 24-grid span when nested inside ProCard row */
    colSpan?: number | string | undefined;
    /** Bottom footer summary slot */
    footer?: Snippet;
    /** Card content slot */
    children?: Snippet;
    /** Card size */
    size?: 'default' | 'small';
    /** Additional CSS classes */
    class?: string;
    [key: string]: unknown;
  }

  let {
    title,
    tip,
    tooltip,
    value,
    prefix,
    suffix,
    precision,
    status,
    icon,
    statistic,
    operation,
    loading = false,
    trends = [],
    extra,
    chart,
    chartPlacement = 'bottom',
    colSpan,
    footer,
    children,
    size = 'default',
    class: className = '',
    ...restProps
  }: StatisticCardProps = $props();

  const i18n = useTranslation();
  const resolvedTitle = $derived(title ?? statistic?.title);
  const resolvedTip = $derived(tooltip ?? tip ?? statistic?.tooltip ?? statistic?.tip);
  const resolvedStatus = $derived(status ?? statistic?.status);
  const resolvedIcon = $derived(icon ?? statistic?.icon);
  const resolvedPrefix = $derived(prefix ?? statistic?.prefix);
  const resolvedSuffix = $derived(suffix ?? statistic?.suffix);
  const resolvedPrecision = $derived(precision ?? statistic?.precision);
  const resolvedRawValue = $derived(value !== undefined ? value : (statistic?.value ?? 0));
  const formattedValue = $derived.by(() => {
    if (typeof resolvedRawValue === 'number' && Number.isFinite(resolvedRawValue)) {
      return new Intl.NumberFormat(
        i18n.locale || 'en',
        resolvedPrecision !== undefined
          ? { minimumFractionDigits: resolvedPrecision, maximumFractionDigits: resolvedPrecision }
          : undefined,
      ).format(resolvedRawValue);
    }
    return String(resolvedRawValue);
  });
  const colSpanStyle = $derived(
    typeof colSpan === 'number'
      ? `grid-column: span ${Math.max(1, Math.min(24, colSpan))} / span ${Math.max(1, Math.min(24, colSpan))};`
      : typeof colSpan === 'string' && colSpan
        ? `width: ${colSpan};`
        : undefined,
  );
</script>

<div
  data-svadmin-component="StatisticCard"
  data-chart-placement={chartPlacement}
  style={colSpanStyle}
  class={cn(
    'svadmin-statistic-card flex flex-col justify-between rounded-[4px] border border-border bg-card text-card-foreground shadow-sm hover:border-primary/40 transition-colors',
    size === 'small' ? 'p-3 text-xs' : 'p-4 text-sm',
    className
  )}
  {...restProps}
>
  <!-- Card Header -->
  {#if resolvedTitle || resolvedStatus || extra}
    <div class="flex items-center justify-between pb-2 border-b border-border/60">
      <div class="flex items-center gap-1.5 min-w-0">
        {#if resolvedStatus}
          <span
            data-statistic-status={resolvedStatus}
            class={cn(
              'h-2 w-2 shrink-0 rounded-full',
              resolvedStatus === 'success' && 'bg-success',
              resolvedStatus === 'processing' && 'bg-primary animate-pulse',
              resolvedStatus === 'warning' && 'bg-warning',
              resolvedStatus === 'error' && 'bg-destructive',
              resolvedStatus === 'default' && 'bg-muted-foreground',
            )}
          ></span>
        {/if}
        {#if typeof resolvedTitle === 'function'}
          {@render resolvedTitle()}
        {:else if resolvedTitle}
          <span class="font-medium text-xs text-muted-foreground truncate">{resolvedTitle}</span>
        {/if}
        {#if resolvedTip}
          <span
            title={resolvedTip}
            class="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-muted text-[10px] text-muted-foreground/80 cursor-help"
          >
            ?
          </span>
        {/if}
      </div>
      {#if extra}
        <div class="shrink-0 text-xs text-muted-foreground">
          {@render extra()}
        </div>
      {/if}
    </div>
  {/if}

  {#if loading}
    <div class="my-4 space-y-2 animate-pulse" aria-busy="true">
      <div class="h-7 bg-muted rounded w-2/3"></div>
      <div class="h-4 bg-muted rounded w-1/3"></div>
    </div>
  {:else}
  <div class={cn('my-2.5 flex gap-3', chartPlacement === 'left' ? 'flex-row-reverse items-center justify-between' : chartPlacement === 'right' ? 'flex-row items-center justify-between' : 'flex-col')}>
    <div class="flex items-center gap-3 min-w-0 flex-1">
      {#if resolvedIcon}
        <div class="shrink-0 flex items-center justify-center text-muted-foreground" data-statistic-icon>
          {@render resolvedIcon()}
        </div>
      {/if}
      <div class="min-w-0 flex-1">
        <div class="flex items-baseline gap-1">
          {#if resolvedPrefix}
            <span class="text-sm font-medium text-muted-foreground">{resolvedPrefix}</span>
          {/if}
          <span class={cn('font-bold tracking-tight text-foreground font-mono leading-none', size === 'small' ? 'text-xl' : 'text-2xl sm:text-3xl')}>
            {formattedValue}
          </span>
          {#if resolvedSuffix}
            <span class="text-xs text-muted-foreground font-normal ms-0.5">{resolvedSuffix}</span>
          {/if}
        </div>

      <!-- Trend Indicators (YoY / MoM) -->
      {#if trends.length > 0}
        <div class="flex flex-wrap items-center gap-3 mt-2 text-xs">
          {#each trends as trend, idx (trend.label ? trend.label + idx : idx)}
            <div class="flex items-center gap-1">
              {#if trend.label}
                <span class="text-muted-foreground text-[11px]">{trend.label}</span>
              {/if}
              <span
                class={cn(
                  'inline-flex items-center text-xs font-medium font-mono',
                  trend.direction === 'up' ? 'text-success' : 'text-destructive'
                )}
              >
                {#if trend.direction === 'up'}
                  <svg class="w-3 h-3 shrink-0 me-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                  </svg>
                {:else}
                  <svg class="w-3 h-3 shrink-0 me-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                {/if}
                {trend.value}
              </span>
            </div>
          {/each}
        </div>
      {/if}
      </div>
    </div>
    {#if chart}
      <div class={cn(chartPlacement === 'bottom' ? 'w-full' : 'shrink-0')}>
        {@render chart()}
      </div>
    {/if}
  </div>
  {/if}

  {#if operation}
    <div class="mt-2 flex items-center text-xs text-muted-foreground" data-statistic-operation>
      {#if typeof operation === 'function'}
        {@render operation()}
      {:else}
        <span>{operation}</span>
      {/if}
    </div>
  {/if}

  <!-- Body Content -->
  {#if children}
    <div class="mt-1 text-xs text-muted-foreground">
      {@render children()}
    </div>
  {/if}

  <!-- Footer -->
  {#if footer}
    <div class="mt-3 pt-2.5 border-t border-border/60 text-xs text-muted-foreground">
      {@render footer()}
    </div>
  {/if}
</div>
