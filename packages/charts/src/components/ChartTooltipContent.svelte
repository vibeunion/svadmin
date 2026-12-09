<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import { cn } from './chart-utils.js';
  import { formatChartNumberLocale } from './chart-i18n.js';
  import {
    getChartConfigResolver,
    resolveChartSeriesColor,
    sanitizeChartCssKey,
    type ChartConfig,
  } from './chart-config.js';
  import type { ChartDir } from './chart-core-helpers.js';

  export interface ChartTooltipPayloadItem {
    name?: string | undefined;
    dataKey?: string | undefined;
    value?: number | string | undefined;
    color?: string | undefined;
    payload?: Record<string, unknown> | undefined;
  }

  interface Props {
    active?: boolean | undefined;
    payload?: ChartTooltipPayloadItem[] | undefined;
    label?: string | number | undefined;
    config?: ChartConfig | undefined;
    indicator?: 'dot' | 'line' | 'dashed' | undefined;
    hideLabel?: boolean | undefined;
    hideIndicator?: boolean | undefined;
    labelKey?: string | undefined;
    nameKey?: string | undefined;
    labelFormatter?: ((label: string | number, payload: ChartTooltipPayloadItem[]) => string) | undefined;
    formatter?: ((value: unknown, name: string, item: ChartTooltipPayloadItem, index: number) => string) | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    class?: string | undefined;
  }

  let {
    active = true,
    payload = [],
    label,
    config: configProp,
    indicator = 'dot',
    hideLabel = false,
    hideIndicator = false,
    labelKey,
    nameKey,
    labelFormatter,
    formatter,
    locale,
    dir,
    class: className = '',
  }: Props = $props();

  // 组件初始化阶段同步捕获上下文引用，避免在 $derived 中调用 getContext 触发 Svelte 5 lifecycle_outside_component
  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());

  function resolveKey(item: ChartTooltipPayloadItem, index: number): string {
    if (nameKey && item.payload && typeof item.payload[nameKey] === 'string') {
      return String(item.payload[nameKey]);
    }
    return item.dataKey ?? item.name ?? `series-${index}`;
  }

  function isSnippetIcon(icon: Component<Record<string, unknown>> | Snippet | undefined): icon is Snippet {
    return typeof icon === 'function' && icon.length === 1;
  }

  const resolvedLabel = $derived.by(() => {
    if (hideLabel) return '';
    const first = payload[0];
    const raw = labelKey && first?.payload?.[labelKey] !== undefined
      ? String(first.payload[labelKey])
      : label;
    if (raw === undefined || raw === null || raw === '') return '';
    if (labelFormatter) return labelFormatter(raw, payload);
    const cfgLabel = typeof raw === 'string' ? config?.[raw]?.label : undefined;
    return cfgLabel ?? String(raw);
  });
</script>

{#if active && payload.length > 0}
  <div
    data-slot="chart-tooltip-content"
    data-svadmin-component="ChartTooltipContent"
    data-indicator={indicator}
    {dir}
    role="status"
    aria-live="polite"
    class={cn(
      'grid min-w-36 items-start gap-1.5 rounded-lg border border-border/60 bg-popover px-2.5 py-1.5 text-start text-xs text-popover-foreground shadow-md',
      className,
    )}
  >
    {#if resolvedLabel}
      <div class="font-medium text-foreground" data-tooltip-label>{resolvedLabel}</div>
    {/if}
    <div class="grid gap-1.5">
      {#each payload as item, index (resolveKey(item, index) + '-' + index)}
        {@const key = resolveKey(item, index)}
        {@const entry = config?.[key]}
        {@const swatch = item.color ?? (entry ? `var(--color-${sanitizeChartCssKey(key)}, ${entry.color ?? entry.theme?.light ?? 'var(--primary)'})` : resolveChartSeriesColor(config, key, index))}
        {@const displayName = entry?.label ?? item.name ?? key}
        {@const displayValue = formatter
          ? formatter(item.value, displayName, item, index)
          : typeof item.value === 'number'
            ? formatChartNumberLocale(item.value, locale)
            : String(item.value ?? '')}
        <div class="flex w-full flex-wrap items-center justify-between gap-2" data-tooltip-item={key}>
          <div class="flex items-center gap-1.5 text-muted-foreground">
            {#if !hideIndicator}
              {#if entry?.icon}
                {#if isSnippetIcon(entry.icon)}
                  {@render entry.icon()}
                {:else}
                  {@const IconComp = entry.icon}
                  <IconComp class="h-3 w-3 shrink-0" />
                {/if}
              {:else if indicator === 'dot'}
                <span class="h-2.5 w-2.5 shrink-0 rounded-[2px]" style:background-color={swatch} data-tooltip-indicator="dot" aria-hidden="true"></span>
              {:else if indicator === 'line'}
                <span class="h-3 w-1 shrink-0 rounded-full" style:background-color={swatch} data-tooltip-indicator="line" aria-hidden="true"></span>
              {:else}
                <span class="h-3 w-0 shrink-0 border-s-2 border-dashed" style:border-color={swatch} data-tooltip-indicator="dashed" aria-hidden="true"></span>
              {/if}
            {/if}
            <span>{displayName}</span>
          </div>
          <span class="font-mono font-medium tabular-nums text-foreground">{displayValue}</span>
        </div>
      {/each}
    </div>
  </div>
{/if}
