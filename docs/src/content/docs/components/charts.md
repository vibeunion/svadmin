---
title: Charts (@svadmin/charts)
description: Accessible, semantic-token-driven SVG/Canvas data visualization suite for Svelte 5 admin dashboards with optional LayerChart and ECharts adapters
---

`@svadmin/charts` provides 44 built-in statistical chart components (45+ Svelte component exports including `ChartInteractiveOverlay` and `SpeedometerGauge`), composable token-driven chart primitives (`ChartContainer`, `ChartTooltipContent`, `ChartLegendContent`, `createSvadminChartConfig`), and optional ecosystem adapter subpaths (`@svadmin/charts/layerchart` and `@svadmin/charts/echarts`). Every built-in component uses Svelte 5 runes, semantic CSS design tokens, and `ResizeObserver` responsive sizing.

## Installation

```sh
bun add @svadmin/charts
```

Import components directly from `@svadmin/charts`:

```svelte
<script lang="ts">
  import {
    ComboChart,
    VennChart,
    TinyProgress,
    ParallelChart,
    OrganizationGraph,
  } from '@svadmin/charts';
</script>
```

## Token-Driven Chart Primitives

Compose custom visualizations or wrap existing charts with shared `--color-*` semantic series tokens, theme-aware light/dark switching, tooltips, and interactive legends:

- **`createSvadminChartConfig(config)`**: Normalizes a `ChartConfig` map (`{ label, color, icon, theme: { light, dark } }`).
- **`ChartContainer`**: Injects `--color-<key>` custom properties onto `[data-chart="..."]` (supporting `.dark`, `[data-theme="dark"]`, and explicit `theme="light" | "dark"`) and provides config context to descendants.
- **`ChartTooltipContent`**: Renders structured tooltip rows with `indicator="dot" | "line" | "dashed"`, custom `formatter` / `labelFormatter`, and icon/swatch resolution from `ChartConfig`.
- **`ChartLegendContent`**: Renders horizontal or interactive toggleable legend items (`onToggle`, `hiddenKeys`, `verticalAlign="top" | "bottom"`).
- **`getChartBrushContext()`**: Reads the `'svadmin-chart-brush'` range/slice context when nested inside `@svadmin/ui`'s `ChartContainer`.

```svelte
<script lang="ts">
  import {
    ChartContainer,
    ChartLegendContent,
    ChartTooltipContent,
    LineChart,
    createSvadminChartConfig,
  } from '@svadmin/charts';

  const chartConfig = createSvadminChartConfig({
    desktop: { label: 'Desktop', theme: { light: '#165DFF', dark: '#3C7EFF' } },
    mobile: { label: 'Mobile', color: 'var(--chart-2)' },
  });
</script>

<ChartContainer id="traffic-overview" config={chartConfig} title="Traffic Overview">
  <LineChart
    categories={['Mon', 'Tue', 'Wed', 'Thu']}
    series={[
      { name: 'Desktop', data: [120, 148, 162, 190], color: 'var(--color-desktop)' },
      { name: 'Mobile', data: [84, 96, 112, 134], color: 'var(--color-mobile)' },
    ]}
    showLegend={false}
  />
  <ChartLegendContent />
  <ChartTooltipContent
    label="Thu"
    payload={[
      { dataKey: 'desktop', value: 190 },
      { dataKey: 'mobile', value: 134 },
    ]}
  />
</ChartContainer>
```

## Component Catalog

### Trend & Comparison

| Component | Purpose | Key Props |
| --- | --- | --- |
| `LineChart` | Multi-series trend lines with optional smooth curves, `markLine`, `markArea` | `categories`, `series`, `smooth`, `slider`, `brush`, `showExport` |
| `AreaChart` | Stacked or overlapping area trends | `categories`, `series`, `stacked`, `slider`, `showExport` |
| `BarChart` | Vertical/horizontal grouped & stacked bars | `categories`, `series`, `orientation`, `stacked`, `showExport` |
| `ComboChart` | Mixed `bar`, `line`, and `area` series on dual left/right Y axes | `categories`, `series`, `leftAxisTitle`, `rightAxisTitle`, `slider`, `brush` |
| `DualAxesChart` | Column + line dual-axis correlation | `data`, `series`, `leftFormat`, `rightFormat` |
| `BidirectionalBarChart` | Positive vs. negative mirrored comparison bars | `data`, `positiveLabel`, `negativeLabel` |
| `WaterfallChart` | Cumulative positive/negative delta breakdown | `data`, `showTotal` |

### Part-to-Whole, Funnel & Spatial

| Component | Purpose | Key Props |
| --- | --- | --- |
| `PieChart` / `DonutChart` / `RoseChart` | Proportional slices, ring totals, and Nightingale rose radii | `data`, `innerRadius`, `showLabels`, `onSelect` |
| `FunnelChart` | Stage conversion drop-off visualization | `data`, `showConversion`, `onSelect` |
| `VennChart` | Set intersections (`sets: string[]`, `size`) with legend filtering | `sets`, `showLabels`, `showLegend`, `onSelect` |
| `MarimekkoChart` | Two-dimensional variable-width stacked market share columns | `data`, `showLabels`, `onSelect` |
| `GeoMapChart` | Region choropleth and bubble overlays (`mercator` / `equirectangular`) | `features`, `regions`, `bubbles`, `projection` |

### Statistical, Multi-Dimensional & Financial

| Component | Purpose | Key Props |
| --- | --- | --- |
| `ScatterChart` / `BubbleChart` | XY correlation and sized 3-metric scatter plots | `data`, `xFormat`, `yFormat`, `brush` |
| `BoxPlotChart` / `ViolinChart` | Quartile whiskers, outliers, and kernel density distributions | `data`, `showOutliers` |
| `HistogramChart` | Frequency distribution bins | `values`, `bins` |
| `ParallelChart` | Multi-axis multivariate comparison (`ParallelDimension[]`) | `data`, `dimensions`, `smooth`, `onSelect` |
| `RadarChart` / `RadialBarChart` | Multi-attribute scoring polygons and concentric progress rings | `indicators`, `series` / `data` |
| `CandlestickChart` / `StockChart` | OHLC financial candles, moving averages, and volume bars | `data`, `showVolume`, `slider` |
| `HeatmapChart` / `CalendarHeatmapChart` | Density matrices and daily activity calendars | `data`, `xLabels`, `yLabels` / `year` |
| `FacetChart` | Small-multiples trellis panels | `panels`, `columns` |

### Hierarchy, Topology & Text

| Component | Purpose | Key Props |
| --- | --- | --- |
| `TreemapChart` / `SunburstChart` | Nested proportional rectangles and radial rings | `data`, `onSelect` |
| `SankeyChart` / `ChordChart` | Weighted node-to-node flows and circular chord relationships | `data` / `links`, `onSelect` |
| `GraphChart` | Force/relational node-link topology | `data` (`nodes`, `links`), `onSelect` |
| `OrganizationGraph` | Collapsible vertical or horizontal org hierarchy (`OrgNode`) | `data`, `direction`, `collapsible`, `onSelect` |
| `DecompositionTreeChart` | Interactive root-cause drill-down tree | `data`, `onSelect` |
| `WordCloudChart` | Frequency-weighted tag cloud | `data`, `onSelect` |

### KPI Gauges & Tiny Sparklines

| Component | Purpose | Key Props |
| --- | --- | --- |
| `GaugeChart` (`SpeedometerGauge`) | Arc/speedometer KPI gauge with configurable `thresholds` | `value`, `min`, `max`, `thresholds`, `mode` |
| `BulletChart` | Actual vs. target against qualitative background bands | `data` (`actual`, `target`, `ranges`) |
| `LiquidChart` | Animated wave fill ratio indicator | `percent`, `label` |
| `TinySparkline` / `TinyLine` / `TinyArea` / `TinyColumn` | Inline table-cell micro trends | `data`, `width`, `height`, `color` |
| `RingProgress` / `TinyProgress` | Compact inline circular or horizontal progress indicator | `percent`, `width`, `height`, `showLabel`, `color`, `trackColor` |

## Optional Ecosystem Adapters

`@svadmin/charts` keeps `layerchart` and `echarts` as optional peer dependencies so apps that only use built-in D3/SVG charts pay zero extra bundle weight.

### LayerChart v2 Adapter (`@svadmin/charts/layerchart`)

Install the optional peer dependency:

```sh
bun add layerchart
```

Import the neutral token stylesheet `@svadmin/charts/layerchart.css` once in your layout or component entry, then compose with `LayerChartContainer`, `LayerChartTooltip`, `createLayerChartConfig`, and curated LayerChart v2 primitives (`Chart`, `Svg`, `Canvas`, `Html`, `Axis`, `Grid`, `Bars`, `Bar`, `Spline`, `Area`, `Pie`, `Arc`, `Points`, `Highlight`, `Tooltip`, `Labels`, `Legend`):

```svelte
<script lang="ts">
  import '@svadmin/charts/layerchart.css';
  import {
    Axis,
    Bars,
    Chart,
    Grid,
    LayerChartContainer,
    LayerChartTooltip,
    Svg,
    createLayerChartConfig,
  } from '@svadmin/charts/layerchart';

  const data = [
    { label: 'Mon', orders: 142 },
    { label: 'Tue', orders: 186 },
    { label: 'Wed', orders: 164 },
  ];

  const config = createLayerChartConfig({
    orders: { label: 'Orders', theme: { light: '#165DFF', dark: '#3C7EFF' } },
  });
</script>

<LayerChartContainer id="orders-lc" {config} height={260}>
  <Chart {data} x="label" y="orders" yDomain={[0, null]} padding={{ left: 32, bottom: 24 }}>
    {#snippet children()}
      <Svg>
        <Grid y />
        <Axis placement="left" />
        <Axis placement="bottom" />
        <Bars fill="var(--color-orders)" radius={4} />
      </Svg>
      <LayerChartTooltip {config} />
    {/snippet}
  </Chart>
</LayerChartContainer>
```

### ECharts Adapter (`@svadmin/charts/echarts`)

Install the optional peer dependency:

```sh
bun add echarts
```

Use `EChart` with tree-shaken `echartsModules`, automatic `ResizeObserver` sizing, `.dark` / `[data-color-scheme="dark"]` theme synchronization via `createSvadminEChartsTheme` & `registerSvadminEChartsTheme`, and preset builders (`createLineOption`, `createBarOption`, `createPieOption`, `createRadarOption`). `EChart` renders an SSR-safe placeholder on the server and exposes `getInstance()` and `exportDataURL()` in the browser.

```svelte
<script lang="ts">
  import { BarChart, LineChart } from 'echarts/charts';
  import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';
  import { EChart, createLineOption } from '@svadmin/charts/echarts';

  const option = createLineOption({
    categories: ['Q1', 'Q2', 'Q3', 'Q4'],
    series: [
      { name: 'Revenue', data: [120, 148, 175, 210], area: true },
      { name: 'Orders', data: [90, 112, 134, 158] },
    ],
  });
</script>

<EChart
  {option}
  height={280}
  renderer="canvas"
  echartsModules={[LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]}
/>
```

## Interactive Features

### Crosshair, Zoom, Slider & Brush

Time-series and multi-category charts (`LineChart`, `AreaChart`, `BarChart`, `ComboChart`, `StockChart`, `ScatterChart`) integrate `ChartInteractiveOverlay` and `ChartDataZoomSlider`:

- **Crosshair & Floating Tooltip**: Tracks active category/series values and aligns automatically to avoid container clipping.
- **Zoom Controls & Range Slider**: Pass `showZoomControls` or `slider` to zoom in/out, pan across slices, or drag window endpoints.
- **Brush Selection**: Enable `brush` to select a sub-range directly on the plot area.
- **Large Dataset Decimation**: `lttbDecimate` and `shouldUseCanvasFastPath` (`CANVAS_FAST_PATH_THRESHOLD`) keep high-density series responsive.

### Export (PNG, SVG, CSV)

Pass `showExport` and `exportFilename` to render `ChartExportToolbar`, or wrap charts in `@svadmin/ui`'s `ChartContainer` (which detects the rendered chart `<svg>` vs. canvas-only widgets automatically), or call the helpers directly:

- `exportChartAsPNG(container, filename)`
- `exportChartAsSVG(svg, filename)` — resolves CSS custom properties via `resolveSvgCssVariables` so exported SVGs preserve theme colors outside the document.
- `exportChartAsCSV(columns, rows, filename)`

### Accessibility & Internationalization

- **Screen-Reader Data Table**: Charts automatically render `ChartDataTable` (`.sr-only` semantic `<table>` with `<caption>`, `<th scope="col">`, and `<th scope="row">`) so assistive technologies can inspect every point.
- **Locale-Aware Formatting**: Pass `locale` (e.g. `'en'`, `'zh-CN'`) or use `chartMessages`, `formatChartNumberLocale`, `formatChartPercentLocale`, and `formatChartDateLabel`.
- **Unified States**: Every full chart accepts `loading`, `error`, and `emptyText` props backed by `ChartStatusState`.

## Example: ComboChart + OrganizationGraph + VennChart

```svelte
<script lang="ts">
  import { ComboChart, OrganizationGraph, TinyProgress, VennChart } from '@svadmin/charts';

  const comboSeries = [
    { name: 'Orders', type: 'bar' as const, data: [120, 148, 165, 190], yAxis: 'left' as const },
    { name: 'Conversion %', type: 'line' as const, data: [3.2, 3.8, 4.1, 4.6], yAxis: 'right' as const, smooth: true },
  ];

  const vennSets = [
    { sets: ['Web'], label: 'Web', size: 640 },
    { sets: ['Mobile'], label: 'Mobile', size: 480 },
    { sets: ['Web', 'Mobile'], label: 'Both', size: 210 },
  ];
</script>

<ComboChart
  categories={['Q1', 'Q2', 'Q3', 'Q4']}
  series={comboSeries}
  leftAxisTitle="Orders"
  rightAxisTitle="Rate (%)"
  slider
  showExport
  exportFilename="quarterly-conversion"
/>

<VennChart sets={vennSets} showExport />

<TinyProgress percent={0.78} showLabel />
```
