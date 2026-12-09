---
title: 图表组件 (@svadmin/charts)
description: 面向 Svelte 5 管理后台的无障碍、语义令牌驱动的 SVG/Canvas 数据可视化套件，并支持可选 LayerChart 与 ECharts 适配器
---

`@svadmin/charts` 提供 44 个内置统计图表组件（含 `ChartInteractiveOverlay` 与 `SpeedometerGauge` 别名共 45+ 个 Svelte 组件导出）、令牌驱动的组合式图表原语（`ChartContainer`、`ChartTooltipContent`、`ChartLegendContent`、`createSvadminChartConfig`），以及可选生态适配器子路径（`@svadmin/charts/layerchart` 与 `@svadmin/charts/echarts`）。所有内置组件均基于 Svelte 5 Runes、语义化 CSS 设计令牌与 `ResizeObserver` 自适应尺寸构建。

## 安装

```sh
bun add @svadmin/charts
```

从 `@svadmin/charts` 直接按需导入：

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

## 令牌驱动的图表原语

使用统一原语自定义组合图表，或为内置图表注入 `--color-*` 语义系列令牌、明暗主题自动切换、结构化提示框与交互式图例：

- **`createSvadminChartConfig(config)`**：规范化 `ChartConfig` 系列配置映射（`{ label, color, icon, theme: { light, dark } }`）。
- **`ChartContainer`**：向 `[data-chart="..."]` 容器注入 `--color-<key>` 自定义属性（支持 `.dark`、`[data-theme="dark"]` 及显式 `theme="light" | "dark"`），并向下级提供上下文。
- **`ChartTooltipContent`**：渲染结构化提示框条目，支持 `indicator="dot" | "line" | "dashed"`、自定义 `formatter` / `labelFormatter` 以及从 `ChartConfig` 自动解析图标和色块。
- **`ChartLegendContent`**：渲染水平图例或可切换显隐的交互式图例（`onToggle`、`hiddenKeys`、`verticalAlign="top" | "bottom"`）。
- **`getChartBrushContext()`**：当置于 `@svadmin/ui` 的 `ChartContainer` 内部时，安全读取 `'svadmin-chart-brush'` 框选范围与切片数据。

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
    desktop: { label: '桌面端', theme: { light: '#165DFF', dark: '#3C7EFF' } },
    mobile: { label: '移动端', color: 'var(--chart-2)' },
  });
</script>

<ChartContainer id="traffic-overview" config={chartConfig} title="访问趋势概览">
  <LineChart
    categories={['周一', '周二', '周三', '周四']}
    series={[
      { name: '桌面端', data: [120, 148, 162, 190], color: 'var(--color-desktop)' },
      { name: '移动端', data: [84, 96, 112, 134], color: 'var(--color-mobile)' },
    ]}
    showLegend={false}
  />
  <ChartLegendContent />
  <ChartTooltipContent
    label="周四"
    payload={[
      { dataKey: 'desktop', value: 190 },
      { dataKey: 'mobile', value: 134 },
    ]}
  />
</ChartContainer>
```

## 组件目录

### 趋势与对比类

| 组件 | 用途 | 核心属性 |
| --- | --- | --- |
| `LineChart` | 多系列折线趋势，支持平滑曲线、`markLine`、`markArea` | `categories`、`series`、`smooth`、`slider`、`brush`、`showExport` |
| `AreaChart` | 堆叠或重叠面积趋势图 | `categories`、`series`、`stacked`、`slider`、`showExport` |
| `BarChart` | 纵向/横向分组与堆叠柱状图 | `categories`、`series`、`orientation`、`stacked`、`showExport` |
| `ComboChart` | 混合 `bar`、`line`、`area` 系列并支持左右双 Y 轴 | `categories`、`series`、`leftAxisTitle`、`rightAxisTitle`、`slider`、`brush` |
| `DualAxesChart` | 柱线双轴相关性分析 | `data`、`series`、`leftFormat`、`rightFormat` |
| `BidirectionalBarChart` | 正负双向镜像对比柱图 | `data`、`positiveLabel`、`negativeLabel` |
| `WaterfallChart` | 累计增减瀑布分解图 | `data`、`showTotal` |

### 占比、漏斗与空间地理

| 组件 | 用途 | 核心属性 |
| --- | --- | --- |
| `PieChart` / `DonutChart` / `RoseChart` | 饼图、环形统计图与南丁格尔玫瑰图 | `data`、`innerRadius`、`showLabels`、`onSelect` |
| `FunnelChart` | 转化漏斗与阶段流失率 | `data`、`showConversion`、`onSelect` |
| `VennChart` | 集合交集关系（`sets: string[]`, `size`），支持图例过滤 | `sets`、`showLabels`、`showLegend`、`onSelect` |
| `MarimekkoChart` | 不等宽二维堆叠市场份额图 | `data`、`showLabels`、`onSelect` |
| `GeoMapChart` | 区域填色与气泡地图（支持 `mercator` / `equirectangular`） | `features`、`regions`、`bubbles`、`projection` |

### 统计分布、多维与金融

| 组件 | 用途 | 核心属性 |
| --- | --- | --- |
| `ScatterChart` / `BubbleChart` | XY 散点与三维度气泡相关性分析 | `data`、`xFormat`、`yFormat`、`brush` |
| `BoxPlotChart` / `ViolinChart` | 四分位箱线异常值与核密度小提琴分布 | `data`、`showOutliers` |
| `HistogramChart` | 数值频次直方图 | `values`、`bins` |
| `ParallelChart` | 多维平行坐标轴对比（`ParallelDimension[]`） | `data`、`dimensions`、`smooth`、`onSelect` |
| `RadarChart` / `RadialBarChart` | 多指标能力雷达图与同心玉玦进度条 | `indicators`、`series` / `data` |
| `CandlestickChart` / `StockChart` | K 线 OHLC、均线与成交量副图 | `data`、`showVolume`、`slider` |
| `HeatmapChart` / `CalendarHeatmapChart` | 二维热力矩阵与日历热力图 | `data`、`xLabels`、`yLabels` / `year` |
| `FacetChart` | 分面小图矩阵（Small Multiples） | `panels`、`columns` |

### 层次、流向、关系与词云

| 组件 | 用途 | 核心属性 |
| --- | --- | --- |
| `TreemapChart` / `SunburstChart` | 矩形树图与径向旭日图 | `data`、`onSelect` |
| `SankeyChart` / `ChordChart` | 带权桑基流向图与环形和弦图 | `data` / `links`、`onSelect` |
| `GraphChart` | 节点关系拓扑网络 | `data`（`nodes`、`links`）、`onSelect` |
| `OrganizationGraph` | 支持纵向/横向与折叠的组织架构图（`OrgNode`） | `data`、`direction`、`collapsible`、`onSelect` |
| `DecompositionTreeChart` | 指标归因下钻分解树 | `data`、`onSelect` |
| `WordCloudChart` | 词频权重词云图 | `data`、`onSelect` |

### 仪表盘与表格内微图

| 组件 | 用途 | 核心属性 |
| --- | --- | --- |
| `GaugeChart`（`SpeedometerGauge`） | 仪表盘与分级阈值指示器（`thresholds`） | `value`、`min`、`max`、`thresholds`、`mode` |
| `BulletChart` | 实际值、目标值与定性区间对比子弹图 | `data`（`actual`、`target`、`ranges`） |
| `LiquidChart` | 水波纹占比球 | `percent`、`label` |
| `TinySparkline` / `TinyLine` / `TinyArea` / `TinyColumn` | 表格单元格嵌入式迷你趋势图 | `data`、`width`、`height`、`color` |
| `RingProgress` / `TinyProgress` | 紧凑环形与条形进度微图 | `percent`、`width`、`height`、`showLabel`、`color`、`trackColor` |

## 可选生态适配器

`@svadmin/charts` 将 `layerchart` 与 `echarts` 声明为可选 Peer 依赖，仅使用内置 D3/SVG 统计图表的应用无需承担额外包体积。

### LayerChart v2 适配器（`@svadmin/charts/layerchart`）

安装可选 Peer 依赖：

```sh
bun add layerchart
```

在布局或入口中引入中立设计令牌样式 `@svadmin/charts/layerchart.css`，即可使用 `LayerChartContainer`、`LayerChartTooltip`、`createLayerChartConfig` 以及精简导出的 LayerChart v2 原语（`Chart`、`Svg`、`Canvas`、`Html`、`Axis`、`Grid`、`Bars`、`Bar`、`Spline`、`Area`、`Pie`、`Arc`、`Points`、`Highlight`、`Tooltip`、`Labels`、`Legend`）：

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
    { label: '周一', orders: 142 },
    { label: '周二', orders: 186 },
    { label: '周三', orders: 164 },
  ];

  const config = createLayerChartConfig({
    orders: { label: '订单量', theme: { light: '#165DFF', dark: '#3C7EFF' } },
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

### ECharts 适配器（`@svadmin/charts/echarts`）

安装可选 Peer 依赖：

```sh
bun add echarts
```

通过 `EChart` 组件按需传入 `echartsModules` 实现 Tree-shaking，内置 `ResizeObserver` 自适应缩放、基于 `createSvadminEChartsTheme` 与 `registerSvadminEChartsTheme` 的 `.dark` / `[data-color-scheme="dark"]` 主题同步，以及预设配置工厂（`createLineOption`、`createBarOption`、`createPieOption`、`createRadarOption`）。`EChart` 在服务端渲染阶段仅输出安全的占位容器，并在浏览器端暴露 `getInstance()` 与 `exportDataURL()`。

```svelte
<script lang="ts">
  import { BarChart, LineChart } from 'echarts/charts';
  import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';
  import { EChart, createLineOption } from '@svadmin/charts/echarts';

  const option = createLineOption({
    categories: ['Q1', 'Q2', 'Q3', 'Q4'],
    series: [
      { name: '营收', data: [120, 148, 175, 210], area: true },
      { name: '订单量', data: [90, 112, 134, 158] },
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

## 交互与工程能力

### 十字准星、缩放滑块与框选（Brush）

趋势及坐标类图表（`LineChart`、`AreaChart`、`BarChart`、`ComboChart`、`StockChart`、`ScatterChart`）内置 `ChartInteractiveOverlay` 与 `ChartDataZoomSlider`：

- **十字准星与智能 Tooltip**：自动追踪悬停点位并在边缘处反向对齐避免裁切。
- **缩放与时间轴滑块**：传入 `showZoomControls` 或 `slider` 即可缩放、平移或拖拽选区窗口。
- **Brush 框选**：开启 `brush` 支持在坐标系内框选子区间。
- **大数据量抽稀**：内置 `lttbDecimate` 与 `shouldUseCanvasFastPath`（`CANVAS_FAST_PATH_THRESHOLD`），保证高频序列流畅渲染。

### 一键导出（PNG / SVG / CSV）

传入 `showExport` 与 `exportFilename` 即可显示 `ChartExportToolbar`，也可置于 `@svadmin/ui` 的 `ChartContainer` 中（自动区分已渲染的图表 `<svg>` 与纯 Canvas 图表，避免误匹配图标），或直接调用导出工具函数：

- `exportChartAsPNG(container, filename)`
- `exportChartAsSVG(svg, filename)` — 通过 `resolveSvgCssVariables` 将语义 CSS 变量解析为静态色值，确保导出文件脱离宿主样式表后依然色彩完整。
- `exportChartAsCSV(columns, rows, filename)`

### 无障碍（A11y）与多语言

- **读屏数据表**：图表自动伴随渲染 `ChartDataTable`（带有 `.sr-only`、`<caption>`、`<th scope="col">` 与 `<th scope="row">` 的语义化 `<table>`），让屏幕阅读器完整访问数据维度。
- **本地化格式**：支持 `locale`（如 `'en'`、`'zh-CN'`）及 `chartMessages`、`formatChartNumberLocale`、`formatChartPercentLocale`、`formatChartDateLabel`。
- **统一状态边界**：完整图表均支持 `loading`、`error` 与 `emptyText`（基于 `ChartStatusState`）。

## 示例：ComboChart + OrganizationGraph + VennChart

```svelte
<script lang="ts">
  import { ComboChart, TinyProgress, VennChart } from '@svadmin/charts';

  const comboSeries = [
    { name: '订单量', type: 'bar' as const, data: [120, 148, 165, 190], yAxis: 'left' as const },
    { name: '转化率 %', type: 'line' as const, data: [3.2, 3.8, 4.1, 4.6], yAxis: 'right' as const, smooth: true },
  ];

  const vennSets = [
    { sets: ['Web'], label: 'Web 端', size: 640 },
    { sets: ['Mobile'], label: '移动端', size: 480 },
    { sets: ['Web', 'Mobile'], label: '双端活跃', size: 210 },
  ];
</script>

<ComboChart
  categories={['Q1', 'Q2', 'Q3', 'Q4']}
  series={comboSeries}
  leftAxisTitle="订单量"
  rightAxisTitle="转化率 (%)"
  slider
  showExport
  exportFilename="quarterly-conversion"
/>

<VennChart sets={vennSets} showExport />

<TinyProgress percent={0.78} showLabel />
```
