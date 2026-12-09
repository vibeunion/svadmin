<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from './chart-utils.js';
  import {
    buildChartInlineStyle,
    buildChartThemeCss,
    sanitizeChartCssKey,
    setChartConfigContext,
    type ChartConfig,
  } from './chart-config.js';

  interface Props {
    id?: string | undefined;
    config: ChartConfig;
    theme?: 'light' | 'dark' | undefined;
    title?: string | undefined;
    description?: string | undefined;
    class?: string | undefined;
    testId?: string | undefined;
    children?: Snippet | undefined;
  }

  const uid = $props.id();

  let {
    id,
    config,
    theme,
    title,
    description,
    class: className = '',
    testId = 'chart-container',
    children,
  }: Props = $props();

  const chartId = $derived(sanitizeChartCssKey(id ?? `svadmin-chart-${uid}`));
  const themeCss = $derived(buildChartThemeCss(chartId, config));
  // 仅当未声明 theme 或显式指定 theme 时写入内联变量，避免覆盖 `.dark` 类规则
  const inlineStyle = $derived.by(() => {
    if (theme) return buildChartInlineStyle(config, theme);
    const flatOnly: ChartConfig = {};
    for (const [key, entry] of Object.entries(config)) {
      if (entry && entry.color && !entry.theme) {
        flatOnly[key] = entry;
      }
    }
    return buildChartInlineStyle(flatOnly, 'light');
  });

  setChartConfigContext(() => config);
</script>

<div
  data-slot="chart"
  data-chart={chartId}
  data-chart-theme={theme}
  data-svadmin-component="ChartContainer"
  data-testid={testId}
  role="region"
  aria-label={title ?? 'Chart'}
  style={inlineStyle || undefined}
  class={cn('svadmin-chart-container relative flex w-full flex-col gap-2 text-xs', className)}
>
  {#if themeCss}
    <svelte:element this={'style'}>{themeCss}</svelte:element>
  {/if}
  {#if title || description}
    <div class="flex flex-col gap-0.5">
      {#if title}
        <h3 class="text-sm font-semibold text-foreground">{title}</h3>
      {/if}
      {#if description}
        <p class="text-xs text-muted-foreground">{description}</p>
      {/if}
    </div>
  {/if}
  {@render children?.()}
</div>
