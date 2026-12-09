<script lang="ts">
  /**
   * SSR PieChart — renders SVG pie slices plus a list with the same shares.
   */
  import LiteChartSvg from './LiteChartSvg.svelte';

  interface DataPoint {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: DataPoint[];
    title?: string;
  }

  let { data, title }: Props = $props();

  const rows = $derived(data.map((point) => [point.label, point.value] as [string, number]));
  const total = $derived(data.reduce((sum, d) => sum + d.value, 0));
  const defaultColors = ['#165DFF', '#FF7D00', '#00B42A', '#F53F3F', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];
</script>

<div class="lite-card lite-card-flush">
  {#if title}
    <div class="lite-card-header">
      <h2 class="lite-card-title">{title}</h2>
    </div>
  {/if}
  <LiteChartSvg kind="pie" {rows} {title} />
  <div class="lite-card-body lite-stack-md">
    {#each data as point, i (i)}
      {@const pct = total > 0 ? ((point.value / total) * 100).toFixed(1) : '0.0'}
      <div class="lite-inline-lg" style="align-items: center; font-size: 13px;">
        <span style="width: 12px; height: 12px; border-radius: 50%; background: {point.color ?? defaultColors[i % defaultColors.length]}; flex-shrink: 0;"></span>
        <span class="lite-chart-label" style="flex: 1; color: #1D2129;">{point.label}</span>
        <span class="lite-chart-value" style="color: #4E5969; font-weight: 500;">{point.value}</span>
        <span class="lite-chart-pct" style="color: #86909C; font-size: 12px; min-width: 48px; text-align: right;">{pct}%</span>
      </div>
    {/each}
    {#if data.length === 0}
      <p class="lite-chart-empty" style="color: #86909C; font-style: italic; text-align: center; margin: 0;">No data</p>
    {/if}
  </div>
</div>
