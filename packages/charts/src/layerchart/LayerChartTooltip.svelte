<script lang="ts">
  import { LAYERCHART_THEME_VARS_CLASS } from './layer-helpers.js';
  import { getContext, type ComponentProps, type Snippet } from 'svelte';
  import { Tooltip } from 'layerchart';
  import { cn } from '../components/chart-utils.js';
  import { getChartConfigResolver, type ChartConfig } from '../components/chart-config.js';
  import { formatChartNumberLocale, resolveChartLocale } from '../components/chart-i18n.js';
  import ChartTooltipContent, { type ChartTooltipPayloadItem } from '../components/ChartTooltipContent.svelte';
  import {
    LAYERCHART_CONTEXT_KEY,
    resolveLayerChartColor,
    toLayerChartConfig,
    type LayerChartConfig,
    type LayerChartContextValue,
  } from './config.js';

  type RootTooltipProps = ComponentProps<typeof Tooltip.Root>;
  type DatumRecord = Record<string, unknown>;

  interface Props {
    data?: DatumRecord | null | undefined;
    config?: LayerChartConfig | ChartConfig | undefined;
    label?: string | undefined;
    labelKey?: string | undefined;
    keys?: string[] | undefined;
    hideLabel?: boolean | undefined;
    hideIndicator?: boolean | undefined;
    indicator?: 'dot' | 'line' | 'dashed' | undefined;
    locale?: string | undefined;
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
    locale,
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
  const readChartConfig = getChartConfigResolver();
  const chartConfigCtx = $derived(readChartConfig());
  const resolvedConfig = $derived<LayerChartConfig>(
    configProp
      ? toLayerChartConfig(configProp as ChartConfig)
      : ctx?.config ?? toLayerChartConfig(chartConfigCtx),
  );
  const isDark = $derived(ctx?.isDark ?? false);
  const resolvedLocale = $derived(locale ?? ctx?.locale ?? resolveChartLocale());

  function resolveHeader(datum: DatumRecord | null | undefined): string {
    if (label) return label;
    if (!datum) return '';
    if (labelKey && datum[labelKey] != null) return String(datum[labelKey]);
    for (const candidate of ['label', 'name', 'category', 'date', 'x']) {
      if (datum[candidate] != null) return String(datum[candidate]);
    }
    return '';
  }

  function buildPayload(datum: DatumRecord | null | undefined): ChartTooltipPayloadItem[] {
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
      const formatted = valueFormatter
        ? valueFormatter(rawValue, key, datum)
        : typeof rawValue === 'number'
          ? formatChartNumberLocale(rawValue, resolvedLocale)
          : rawValue == null
            ? '—'
            : String(rawValue);
      return {
        dataKey: key,
        name: cfg?.label ?? key,
        value: valueFormatter ? formatted : (typeof rawValue === 'number' || typeof rawValue === 'string' ? rawValue : formatted),
        color: resolveLayerChartColor(resolvedConfig, key, index, isDark),
        payload: datum,
      };
    });
  }
</script>

{#snippet cardContent(datum: DatumRecord | null | undefined)}
  {#if datum}
    {@const headerText = resolveHeader(datum)}
    {@const payloadItems = buildPayload(datum)}
    <div class={cn('svadmin-layerchart-tooltip-host', className)} data-svadmin-component="LayerChartTooltip">
      {#if children}
        {@render children({ data: datum })}
      {:else}
        <ChartTooltipContent
          active={true}
          payload={payloadItems}
          label={headerText}
          {indicator}
          {hideLabel}
          {hideIndicator}
          locale={resolvedLocale}
          class="svadmin-layerchart-tooltip"
        />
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
    classes={{ root: `lc-tooltip-root ${LAYERCHART_THEME_VARS_CLASS}`, content: 'p-0 bg-transparent border-0 shadow-none' }}
  >
    {#snippet children({ data: tooltipDatum })}
      {@render cardContent((tooltipDatum ?? null) as DatumRecord | null)}
    {/snippet}
  </Tooltip.Root>
{/if}
