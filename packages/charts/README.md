# `@svadmin/charts`

Zero-`<style>` semantic-token-driven SVG/Canvas statistical visualization suite (`73/73` zero-`<style>` `.svelte` files, 45+ chart exports) for Svelte 5 admin dashboards, with optional `@svadmin/charts/layerchart` and `@svadmin/charts/echarts` ecosystem subpaths.

## Install

```bash
bun add @svadmin/charts
```

All 45+ built-in charts (`LineChart`, `AreaChart`, `BarChart`, `PieChart`, `DonutChart`, `ComboChart`, `GaugeChart`, `SpeedometerGauge`, `LiquidChart`, `RadarChart`, `FunnelChart`, `HeatmapChart`, `WaterfallChart`, `ScatterChart`, `TreemapChart`, `SunburstChart`, `SankeyChart`, `BoxPlotChart`, `GraphChart`, `ParallelChart`, `VennChart`, `OrganizationGraph`, `TinyLine`, `TinyArea`, `TinyColumn`, `TinyProgress`, etc.) run out of the box with zero extra peer dependencies.

## Usage

```svelte
<script lang="ts">
  import {
    ChartContainer,
    ChartLegendContent,
    LineChart,
    createSvadminChartConfig,
  } from '@svadmin/charts';

  const config = createSvadminChartConfig({
    orders: { label: 'Orders', theme: { light: '#165DFF', dark: '#3C7EFF' } },
  });
</script>

<ChartContainer id="orders-trend" {config} title="Daily Orders">
  <LineChart
    categories={['Mon', 'Tue', 'Wed', 'Thu']}
    series={[{ name: 'Orders', data: [120, 148, 162, 190], color: 'var(--color-orders)' }]}
  />
  <ChartLegendContent />
</ChartContainer>
```

Optional adapters: `@svadmin/charts/layerchart` + `@svadmin/charts/layerchart.css` (`@layer components` zero-hex LayerChart v2 bridge) and `@svadmin/charts/echarts` (canonical Tailwind v4 token & dynamic `--font-sans` theme adapter).

License: MIT
