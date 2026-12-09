<script lang="ts">
  import { getContext, type ComponentProps, type Snippet } from 'svelte';
  import { Tooltip } from 'layerchart';
  import { cn } from '../components/chart-utils.js';
  import {
    LAYERCHART_CONTEXT_KEY,
    resolveLayerChartColor,
    type LayerChartConfig,
    type LayerChartContextValue,
  } from './config.js';

  type RootTooltipProps = ComponentProps<typeof Tooltip.Root>;
  type DatumRecord = Record<string, unknown>;

  interface TooltipItemRow {
    key: string;
    label: string;
    value: string;
    color: string;
  }

  interface Props {
    data?: DatumRecord | null | undefined;
    config?: LayerChartConfig | undefined;
    label?: string | undefined;
    labelKey?: string | undefined;
    keys?: string[] | undefined;
    hideLabel?: boolean | undefined;
    hideIndicator?: boolean | undefined;
    indicator?: 'dot' | 'line' | 'dashed' | undefined;
    valueFormatter?: ((value: unknown, key: string, datum: DatumRecord) => string) | undefined;
    x?: RootTooltipProps['x'] | undefined;
    y?: RootTooltipProps['y'] | undefined;
    anchor?: RootTooltipProps['anchor'] | undefined;
    contained?: RootTooltipProps['contained'] | undefined;
    portal?: RootTooltipProps['portal'] | undefined;
    class?: string | undefined;
    children?: Snippet<[{ data: DatumRecord }]>;
  }

  let {
    data,
    config: configProp,
    label,
    labelKey,
    keys,
    hideLabel = false,
    hideIndicator = false,
    indicator = 'dot',
    valueFormatter,
    x = 'pointer',
    y = 'pointer',
    anchor,
    contained = 'container',
    portal = false,
    class: className = '',
    children,
  }: Props = $props();

  const ctx = getContext<LayerChartContextValue | undefined>(LAYERCHART_CONTEXT_KEY);
  const resolvedConfig = $derived(configProp ?? ctx?.config ?? {});
  const isDark = $derived(ctx?.isDark ?? false);

  function formatDefaultValue(value: unknown): string {
    if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString() : '—';
    if (value == null) return '—';
    return String(value);
  }

  function resolveHeader(datum: DatumRecord | null | undefined): string {
    if (label) return label;
    if (!datum) return '';
    if (labelKey && datum[labelKey] != null) return String(datum[labelKey]);
    for (const candidate of ['label', 'name', 'category', 'date', 'x']) {
      if (datum[candidate] != null) return String(datum[candidate]);
    }
    return '';
  }

  function resolveRows(datum: DatumRecord | null | undefined): TooltipItemRow[] {
    if (!datum) return [];
    const configKeys = Object.keys(resolvedConfig);
    const candidateKeys = keys && keys.length > 0
      ? keys
      : configKeys.length > 0
        ? configKeys.filter((k) => k in datum)
        : Object.keys(datum).filter((k) => typeof datum[k] === 'number');

    return candidateKeys.map((key, index) => {
      const cfg = resolvedConfig[key];
      const rawValue = datum[key];
      return {
        key,
        label: cfg?.label ?? key,
        value: valueFormatter ? valueFormatter(rawValue, key, datum) : formatDefaultValue(rawValue),
        color: resolveLayerChartColor(resolvedConfig, key, index, isDark),
      };
    });
  }
</script>

{#snippet cardContent(datum: DatumRecord | null | undefined)}
  {#if datum}
    {@const headerText = resolveHeader(datum)}
    {@const rows = resolveRows(datum)}
    <div class={cn('svadmin-layerchart-tooltip', className)} data-svadmin-component="LayerChartTooltip">
      {#if children}
        {@render children({ data: datum })}
      {:else}
        {#if !hideLabel && headerText}
          <div class="svadmin-layerchart-tooltip__header">{headerText}</div>
        {/if}
        <div class="svadmin-layerchart-tooltip__list">
          {#each rows as row (row.key)}
            <div class="svadmin-layerchart-tooltip__row">
              <span class="svadmin-layerchart-tooltip__label-group">
                {#if !hideIndicator}
                  <span
                    class={cn(
                      'svadmin-layerchart-tooltip__indicator',
                      `svadmin-layerchart-tooltip__indicator--${indicator}`,
                    )}
                    style={indicator === 'dashed' ? `color:${row.color}` : `background-color:${row.color}`}
                    aria-hidden="true"
                  ></span>
                {/if}
                <span>{row.label}</span>
              </span>
              <span class="svadmin-layerchart-tooltip__value">{row.value}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

{#if data !== undefined}
  {@render cardContent(data)}
{:else}
  <Tooltip.Root
    variant="none"
    {x}
    {y}
    {...(anchor !== undefined ? { anchor } : {})}
    {contained}
    {portal}
    classes={{ root: 'lc-tooltip-root', content: 'p-0 bg-transparent border-0 shadow-none' }}
  >
    {#snippet children({ data: tooltipDatum })}
      {@render cardContent((tooltipDatum ?? null) as DatumRecord | null)}
    {/snippet}
  </Tooltip.Root>
{/if}
