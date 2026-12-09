<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import { cn } from './chart-utils.js';
  import { getChartConfigContext, resolveChartSeriesColor, sanitizeChartCssKey } from './chart-config.js';

  export interface ChartLegendItem {
    value?: string | undefined;
    dataKey?: string | undefined;
    color?: string | undefined;
    inactive?: boolean | undefined;
  }

  interface Props {
    payload?: ChartLegendItem[] | undefined;
    verticalAlign?: 'top' | 'bottom' | undefined;
    nameKey?: string | undefined;
    hideIcon?: boolean | undefined;
    hiddenKeys?: ReadonlySet<string> | readonly string[] | undefined;
    onToggle?: ((key: string) => void) | undefined;
    class?: string | undefined;
  }

  let {
    payload,
    verticalAlign = 'bottom',
    nameKey,
    hideIcon = false,
    hiddenKeys,
    onToggle,
    class: className = '',
  }: Props = $props();

  const config = $derived(getChartConfigContext());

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

  function resolveKey(item: ChartLegendItem, idx: number): string {
    if (nameKey && item.dataKey) return item.dataKey;
    return item.dataKey ?? item.value ?? `series-${idx}`;
  }

  function isSnippetIcon(icon: Component<Record<string, unknown>> | Snippet | undefined): icon is Snippet {
    return typeof icon === 'function' && icon.length === 1;
  }
</script>

{#if items.length > 0}
  <div
    data-slot="chart-legend-content"
    data-svadmin-component="ChartLegendContent"
    data-vertical-align={verticalAlign}
    data-chart-legend
    class={cn(
      'flex flex-wrap items-center justify-center gap-4 text-xs',
      verticalAlign === 'top' ? 'pb-3' : 'pt-3',
      className,
    )}
  >
    {#each items as item, idx (resolveKey(item, idx) + '-' + idx)}
      {@const key = resolveKey(item, idx)}
      {@const entry = config?.[key]}
      {@const label = entry?.label ?? item.value ?? key}
      {@const swatch = item.color ?? (entry ? `var(--color-${sanitizeChartCssKey(key)}, ${entry.color ?? entry.theme?.light ?? 'var(--primary)'})` : resolveChartSeriesColor(config, key, idx))}
      {@const isHidden = Boolean(item.inactive || hiddenSet.has(key))}
      {#if onToggle}
        <button
          type="button"
          aria-pressed={!isHidden}
          data-legend-item={key}
          class={cn(
            'inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity',
            isHidden ? 'opacity-40 line-through' : 'hover:bg-muted',
          )}
          onclick={() => onToggle(key)}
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
  </div>
{/if}
