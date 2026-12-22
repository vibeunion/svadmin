export { default as Chart, type UnifiedChartKind, type UnifiedChartProps } from './components/Chart.svelte';
export { default as AreaChart } from './components/AreaChart.svelte';
export { default as BarChart } from './components/BarChart.svelte';
export { default as LineChart } from './components/LineChart.svelte';
export { default as PieChart } from './components/PieChart.svelte';
export { default as ScatterChart } from './components/ScatterChart.svelte';
export { default as RadarChart } from './components/RadarChart.svelte';
export { default as GaugeChart, default as SpeedometerGauge } from './components/GaugeChart.svelte';
export type { GaugeChartProps, GaugeThreshold, GaugeTone, GaugeType, GaugeMode } from './components/GaugeChart.svelte';
export { default as FunnelChart } from './components/FunnelChart.svelte';
export { default as HeatmapChart } from './components/HeatmapChart.svelte';
export { default as WaterfallChart } from './components/WaterfallChart.svelte';
export { default as RoseChart } from './components/RoseChart.svelte';
export { default as DonutChart } from './components/DonutChart.svelte';
export {
  LIGHT_DATA_PALETTE_20,
  DARK_DATA_PALETTE_20,
  resolveProgressiveDataPalette,
  buildDataPaletteCssVariables,
  observeDataPaletteThemeChanges,
  type DataPaletteMode,
  type ProgressiveDataPaletteOptions,
} from './progressive-data-palette.js';
export {
  CHART_PALETTE,
  observeChartWidth,
  smoothLinePath,
  type MarkLineSpec,
  type MarkAreaSpec,
  type MarkPointSpec,
} from './components/chart-utils.js';
export {
  lttbDecimate,
  lttbDecimateMultiSeries,
  shouldUseCanvasFastPath,
  renderCanvasPolyline,
  configureDprCanvas,
  getDevicePixelRatio,
  resolveCanvasColor,
  CANVAS_FAST_PATH_THRESHOLD,
} from './components/chart-decimation.js';
export {
  CHART_CONFIG_CONTEXT_KEY,
  CHART_BRUSH_CONTEXT_KEY,
  DARK_SAFE_CHART_PALETTE,
  buildAdaptiveDarkChartConfig,
  createSvadminChartConfig,
  resolveChartSeriesColor,
  resolveChartSeriesLabel,
  setChartConfigContext,
  getChartConfigContext,
  getChartConfigResolver,
  getChartBrushContext,
  sanitizeChartCssKey,
  buildChartThemeCss,
  buildChartInlineStyle,
  type AdaptiveDarkChartConfigOptions,
  type ChartConfig,
  type ChartConfigEntry,
  type ChartThemeColors,
  type ChartBrushContextValue,
} from './components/chart-config.js';
export {
  resolveChartRtl,
  observeChartRtl,
  clampBrushRange,
  formatBrushRangeKey,
  resolveSeriesMeta,
  mapCartesianX,
  sanitizeFiniteSeries,
  type ChartDir,
} from './components/chart-core-helpers.js';
export {
  CHART_SYNC_REGISTRY_CONTEXT_KEY,
  buildGappedLinePath,
  createChartSyncRegistry,
  getChartSyncGroup,
  setChartSyncRegistryContext,
  type ChartSyncBrushPayload,
  type ChartSyncGroupController,
  type ChartSyncGroupSnapshot,
  type ChartSyncHoverPayload,
  type ChartSyncRegistry,
  type GappedPlotPoint,
} from './components/chart-sync.svelte.js';
export {
  computeLinearDomain,
  createLinearAxisScale,
  generateTimeTicks,
  createTimeAxisScale,
  scaleLinear,
  scaleBand,
  scalePoint,
  scaleTime,
  scaleLog,
  scaleSqrt,
  type LinearDomainOptions,
  type LinearAxisScaleResult,
} from './components/chart-scales.js';
export { default as ChartContainer } from './components/ChartContainer.svelte';
export { default as ChartTooltipContent, type ChartTooltipPayloadItem } from './components/ChartTooltipContent.svelte';
export { default as ChartLegendContent, type ChartLegendItem } from './components/ChartLegendContent.svelte';
export {
  exportChartAsCSV,
  exportChartAsSVG,
  exportChartAsPNG,
  exportChartAsXLSX,
  exportChartAsPDF,
  findChartSvg,
  resolveSvgCssVariables,
} from './components/chart-export.js';
export {
  chartMessages,
  formatChartNumberLocale,
  formatChartPercentLocale,
  formatChartDateLabel,
  resolveChartLocale,
} from './components/chart-i18n.js';
export { default as ChartInteractiveOverlay } from './components/ChartInteractiveOverlay.svelte';
export { default as TreemapChart } from './components/TreemapChart.svelte';
export { default as SankeyChart } from './components/SankeyChart.svelte';
export { default as BoxPlotChart } from './components/BoxPlotChart.svelte';
export { default as SunburstChart } from './components/SunburstChart.svelte';
export { default as GraphChart } from './components/GraphChart.svelte';
export { default as BubbleChart, type BubbleDatum } from './components/BubbleChart.svelte';
export { default as CandlestickChart, type CandlestickDatum } from './components/CandlestickChart.svelte';
export { default as BulletChart, type BulletDatum } from './components/BulletChart.svelte';
export { default as RadialBarChart, type RadialBarDatum } from './components/RadialBarChart.svelte';
export { default as DualAxesChart, type DualAxesDatum, type DualAxesSeriesItem } from './components/DualAxesChart.svelte';
export { default as LiquidChart } from './components/LiquidChart.svelte';
export { default as HistogramChart } from './components/HistogramChart.svelte';
export { default as CalendarHeatmapChart, type CalendarHeatmapDatum } from './components/CalendarHeatmapChart.svelte';
export { default as WordCloudChart, type WordCloudDatum } from './components/WordCloudChart.svelte';
export { default as ChordChart, type ChordLink } from './components/ChordChart.svelte';
export { default as GeoMapChart, type GeoRegionDatum, type GeoBubbleDatum } from './components/GeoMapChart.svelte';
export { default as StockChart, type StockDatum } from './components/StockChart.svelte';
export { default as TinySparkline } from './components/TinySparkline.svelte';
export { default as TinyLine } from './components/TinyLine.svelte';
export { default as TinyArea } from './components/TinyArea.svelte';
export { default as TinyColumn } from './components/TinyColumn.svelte';
export { default as RingProgress } from './components/RingProgress.svelte';
export { default as TinyProgress } from './components/TinyProgress.svelte';
export { default as BidirectionalBarChart, type BidirectionalBarDatum } from './components/BidirectionalBarChart.svelte';
export { default as ViolinChart, type ViolinGroupDatum } from './components/ViolinChart.svelte';
export { default as MarimekkoChart, type MarimekkoColumnDatum, type MarimekkoSegment } from './components/MarimekkoChart.svelte';
export { default as DecompositionTreeChart, type DecompositionNode } from './components/DecompositionTreeChart.svelte';
export { default as FacetChart, type FacetPanelDatum } from './components/FacetChart.svelte';
export { default as VennChart, type VennSetDatum } from './components/VennChart.svelte';
export { default as ParallelChart, type ParallelDimension, type ParallelDatum } from './components/ParallelChart.svelte';
export { default as OrganizationGraph, type OrgNode } from './components/OrganizationGraph.svelte';
export { default as ComboChart, type ComboSeriesItem } from './components/ComboChart.svelte';
export {
  default as PictorialBarChart,
  type PictorialSymbol,
  type PictorialBarDatum,
  type PictorialBarSeriesItem,
  type PictorialBarSelectPayload,
} from './components/PictorialBarChart.svelte';
export {
  LayerScatterChart,
  LayerRadarChart,
  LayerDualAxesChart,
  LayerGaugeChart,
  LayerTreemapChart,
  LayerHeatmapChart,
  LayerFunnelChart,
  LayerCandlestickChart,
  LayerSankeyChart,
  type LayerScatterDatum,
  type LayerGaugeThreshold,
  type LayerTreemapNode,
  type LayerHeatmapDatum,
  type LayerFunnelDatum,
  type LayerCandlestickDatum,
  type LayerSankeyData,
  type LayerSankeyNodeInput,
  type LayerSankeyLinkInput,
} from './layerchart/index.js';
export {
  createCandlestickOption,
  createBoxplotOption,
  createSankeyOption,
  createTreemapOption,
  createSunburstOption,
  createGraphOption,
  createParallelOption,
  createMapOption,
  createCalendarOption,
  createPictorialBarOption,
  type EChartsCandlestickPresetInput,
  type EChartsBoxplotSeriesInput,
  type EChartsBoxplotPresetInput,
  type EChartsSankeyNodeInput,
  type EChartsSankeyLinkInput,
  type EChartsSankeyPresetInput,
  type EChartsHierarchyDatum,
  type EChartsTreemapPresetInput,
  type EChartsSunburstPresetInput,
  type EChartsGraphNodeInput,
  type EChartsGraphLinkInput,
  type EChartsGraphCategoryInput,
  type EChartsGraphPresetInput,
  type EChartsParallelAxisInput,
  type EChartsParallelPresetInput,
  type EChartsMapDatum,
  type EChartsMapPresetInput,
  type EChartsCalendarPresetInput,
  type EChartsPictorialBarSeriesInput,
  type EChartsPictorialBarPresetInput,
} from './echarts/echarts-presets.js';
export {
  registerMap,
  registerBuiltinGeoMaps,
} from './echarts/echarts-register.js';
export {
  createWaterfallOption,
  createBulletOption,
  createLiquidFillOption,
  createRadialBarOption,
  createHistogramOption,
  createBidirectionalBarOption,
  createWordCloudOption,
  createGeoEffectScatterOption,
  createThemeRiverOption,
  type EChartsWaterfallDatum,
  type EChartsWaterfallPresetInput,
  type EChartsBulletDatum,
  type EChartsBulletPresetInput,
  type EChartsLiquidFillPresetInput,
  type EChartsRadialBarPresetInput,
  type EChartsHistogramPresetInput,
  type EChartsBidirectionalBarPresetInput,
  type EChartsWordCloudDatum,
  type EChartsWordCloudPresetInput,
  type EChartsGeoEffectScatterDatum,
  type EChartsGeoEffectScatterPresetInput,
  type EChartsThemeRiverPresetInput,
} from './echarts/echarts-specialty-presets.js';
export type { TreemapNode } from './components/treemap.js';
export type { SankeyData, SankeyLink, SankeyNode, SankeyNodeAlign } from './components/sankey.js';
export type { BoxPlotGroup, BoxPlotSeriesInput, BoxPlotStats } from './components/boxplot.js';
export type { SunburstNode } from './components/sunburst.js';
export type { GraphData, GraphLink, GraphNode } from './components/graph.js';
export {
  WORLD_GEO_FEATURES,
  CHINA_GEO_FEATURES,
  WORLD_BOUNDS,
  CHINA_BOUNDS,
  featuresToGeoJsonCollection,
  createGeoProjection,
  fitGeoProjection,
  projectGeoJsonCollection,
  projectGeoCoord,
  geoRingsToSvgPath,
  type GeoFeaturePolygon,
  type GeoProjectionType,
  type GeoJsonPosition,
  type GeoJsonGeometry,
  type GeoJsonFeature,
  type GeoJsonFeatureCollection,
} from './components/geo-maps.js';
