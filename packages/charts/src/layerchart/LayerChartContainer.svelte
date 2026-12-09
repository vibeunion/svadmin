<script lang="ts">
  import { setContext, type Snippet } from 'svelte';
  import { cn } from '../components/chart-utils.js';
  import ChartStatusState from '../components/ChartStatusState.svelte';
  import {
    buildLayerChartCssVars,
    detectDarkScheme,
    LAYERCHART_CONTEXT_KEY,
    type LayerChartConfig,
    type LayerChartContextValue,
  } from './config.js';

  interface Props {
    id?: string | undefined;
    config?: LayerChartConfig | undefined;
    height?: number | string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    class?: string | undefined;
    style?: string | undefined;
    children?: Snippet<[{ chartId: string }]>;
  }

  let {
    id,
    config = {},
    height = 260,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    locale,
    class: className = '',
    style: inlineStyle = '',
    children,
  }: Props = $props();

  const generatedId = `svadmin-lc-${Math.random().toString(36).slice(2, 9)}`;
  const chartId = $derived(id ?? generatedId);
  let isDark = $state(detectDarkScheme());

  $effect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const sync = () => {
      isDark = detectDarkScheme();
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-color-scheme'],
    });
    return () => observer.disconnect();
  });

  setContext<LayerChartContextValue>(LAYERCHART_CONTEXT_KEY, {
    get config() {
      return config;
    },
    get isDark() {
      return isDark;
    },
  });

  const numericHeight = $derived(typeof height === 'number' ? height : Number.parseInt(height, 10) || 260);
  const resolvedHeightStyle = $derived(typeof height === 'number' ? `${height}px` : height);
  const cssVarString = $derived.by(() => {
    const vars = buildLayerChartCssVars(config, isDark);
    const entries = Object.entries(vars).map(([k, v]) => `${k}:${v}`);
    if (resolvedHeightStyle) entries.push(`min-height:${resolvedHeightStyle}`);
    if (inlineStyle) entries.push(inlineStyle);
    return entries.join(';');
  });
</script>

<div
  class={cn('svadmin-layerchart-container lc-root-container', className)}
  data-svadmin-component="LayerChartContainer"
  data-chart={chartId}
  data-color-scheme={isDark ? 'dark' : 'light'}
  style={cssVarString}
>
  {#if loading || error || empty}
    <ChartStatusState {loading} {error} {empty} {emptyText} {locale} height={numericHeight} />
  {:else}
    {@render children?.({ chartId })}
  {/if}
</div>
