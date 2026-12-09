<script lang="ts">
  import { getContext } from 'svelte';
  import { cn } from '../components/chart-utils.js';
  import { chartMessages } from '../components/chart-i18n.js';
  import { getChartConfigResolver, type ChartConfig } from '../components/chart-config.js';
  import ChartLegendContent, { type ChartLegendItem } from '../components/ChartLegendContent.svelte';
  import {
    LAYERCHART_CONTEXT_KEY,
    resolveLayerChartColor,
    toLayerChartConfig,
    type LayerChartConfig,
    type LayerChartContextValue,
  } from './config.js';

  interface Props {
    items?: ChartLegendItem[] | undefined;
    config?: LayerChartConfig | ChartConfig | undefined;
    verticalAlign?: 'top' | 'bottom' | undefined;
    nameKey?: string | undefined;
    hideIcon?: boolean | undefined;
    hiddenKeys?: ReadonlySet<string> | readonly string[] | undefined;
    onToggle?: ((key: string) => void) | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  }

  let {
    items,
    config: configProp,
    verticalAlign = 'bottom',
    nameKey,
    hideIcon = false,
    hiddenKeys,
    onToggle,
    locale,
    class: className = '',
  }: Props = $props();

  const ctx = getContext<LayerChartContextValue | undefined>(LAYERCHART_CONTEXT_KEY);
  const readChartConfig = getChartConfigResolver();
  const chartConfigCtx = $derived(readChartConfig());
  const resolvedLocale = $derived(locale ?? ctx?.locale);
  const msg = $derived(chartMessages(resolvedLocale));
  const isDark = $derived(ctx?.isDark ?? false);

  const resolvedConfig = $derived<LayerChartConfig>(
    configProp
      ? toLayerChartConfig(configProp as ChartConfig)
      : ctx?.config ?? toLayerChartConfig(chartConfigCtx),
  );

  const resolvedPayload = $derived.by<ChartLegendItem[]>(() => {
    if (items && items.length > 0) return items;
    return Object.entries(resolvedConfig).map(([key, entry], idx) => ({
      dataKey: key,
      value: entry.label ?? key,
      color: resolveLayerChartColor(resolvedConfig, key, idx, isDark),
    }));
  });
</script>

<div
  data-svadmin-component="LayerChartLegend"
  role="group"
  aria-label={msg.series}
  class={cn('svadmin-layerchart-legend w-full', className)}
>
  <ChartLegendContent
    payload={resolvedPayload}
    {verticalAlign}
    {nameKey}
    {hideIcon}
    {hiddenKeys}
    {onToggle}
  />
</div>
