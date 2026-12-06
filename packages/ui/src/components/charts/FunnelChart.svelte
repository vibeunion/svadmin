<script lang="ts">
  import { formatAdminNumber, formatAdminPercent } from '@svadmin/core';
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';

  interface Stage {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Stage[];
    width?: number;
    stageHeight?: number;
    gap?: number;
    showValue?: boolean;
    showTooltip?: boolean;
    class?: string;
  }

  let {
    data,
    width = 320,
    stageHeight = 52,
    gap = 6,
    showValue = true,
    showTooltip = true,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(220, Math.min(measuredWidth, width)) : width);
  const max = $derived(Math.max(...data.map((item) => item.value), 1));
  const height = $derived(data.length * stageHeight + Math.max(0, data.length - 1) * gap);
  const total = $derived(data[0]?.value ?? 0);

  function halfWidth(value: number) {
    return Math.max(12, (value / max) * (renderWidth / 2 - 12));
  }
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center {className}">
  {#if data.length === 0}
    <p class="py-8 text-sm text-muted-foreground">No data</p>
  {:else}
    <svg viewBox="0 0 {renderWidth} {height}" width={renderWidth} height={height} class="h-auto max-w-full" role="img" aria-label="Funnel chart">
      {#each data as stage, index (stage.label)}
        {@const top = index * (stageHeight + gap)}
        {@const topHalf = halfWidth(stage.value)}
        {@const next = data[index + 1]}
        {@const nextHalf = halfWidth(next?.value ?? stage.value * 0.7)}
        {@const color = stage.color ?? CHART_PALETTE[index % CHART_PALETTE.length]}
        {@const active = hoveredIndex === index}
        <polygon
          points="{renderWidth / 2 - topHalf},{top} {renderWidth / 2 + topHalf},{top} {renderWidth / 2 + nextHalf},{top + stageHeight} {renderWidth / 2 - nextHalf},{top + stageHeight}"
          fill={color}
          fill-opacity={active ? '0.32' : '0.18'}
          stroke={color}
          stroke-width={active ? '2' : '1.5'}
          role="img"
          aria-label="{stage.label}: {stage.value}"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{stage.label}: {stage.value}</title>
        </polygon>
        <text x={renderWidth / 2} y={top + 20} text-anchor="middle" fill="var(--foreground)" font-size="12" font-weight="500" pointer-events="none">
          {stage.label}
        </text>
        {#if showValue}
          <text x={renderWidth / 2} y={top + 37} text-anchor="middle" fill="var(--muted-foreground)" font-size="11" pointer-events="none">
            {formatAdminNumber(stage.value, { locale: null })} · {formatAdminPercent(total > 0 ? stage.value / total : 0, { locale: null, minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          </text>
        {/if}
      {/each}
    </svg>
    {@const hoveredStage = showTooltip && hoveredIndex !== null ? data[hoveredIndex] : undefined}
    {#if hoveredStage && hoveredIndex !== null}
      <div class="pointer-events-none absolute top-2 right-2 z-10">
        <ChartTooltip
          title={hoveredStage.label}
          value="{formatAdminNumber(hoveredStage.value, { locale: null })} ({formatAdminPercent(total > 0 ? hoveredStage.value / total : 0, { locale: null, minimumFractionDigits: 1, maximumFractionDigits: 1 })})"
          color={hoveredStage.color ?? CHART_PALETTE[hoveredIndex % CHART_PALETTE.length]}
        />
      </div>
    {/if}
  {/if}
</div>