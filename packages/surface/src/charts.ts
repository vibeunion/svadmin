import { defineSurfaceCatalog, styledSurfaceCatalog, type SurfaceRenderCatalog } from './catalog.js';
import { createChartsSurfaceDefinitions } from './charts-definitions.js';
import FunnelChartWidget from './components/FunnelChartWidget.svelte';
import RadarChartWidget from './components/RadarChartWidget.svelte';
import GaugeChartWidget from './components/GaugeChartWidget.svelte';
import DualAxesChartWidget from './components/DualAxesChartWidget.svelte';
import HighDensityChartWidget from './components/HighDensityChartWidget.svelte';

export {
  funnelChartPropsSchema,
  radarChartPropsSchema,
  gaugeChartPropsSchema,
  dualAxesChartPropsSchema,
  heatmapChartPropsSchema,
  treemapChartPropsSchema,
  sankeyChartPropsSchema,
  waterfallChartPropsSchema,
  sparklineMetricPropsSchema,
  syncedLineChartPropsSchema,
  chartsSurfaceWidgetDefinitions,
  createChartsSurfaceDefinitions,
  type FunnelChartWidgetProps,
  type RadarChartWidgetProps,
  type GaugeChartWidgetProps,
  type DualAxesChartWidgetProps,
  type HeatmapChartWidgetProps,
  type TreemapChartWidgetProps,
  type SankeyChartWidgetProps,
  type WaterfallChartWidgetProps,
  type SparklineMetricWidgetProps,
  type SyncedLineChartWidgetProps,
} from './charts-definitions.js';

/**
 * 在现有渲染目录上组合挂载 `@svadmin/charts` 高级统计与跨图联动图表。
 */
export function createChartsSurfaceCatalog(
  base: SurfaceRenderCatalog = styledSurfaceCatalog,
): SurfaceRenderCatalog {
  const definitions = createChartsSurfaceDefinitions(base);
  const components = new Map(base.widgets.map((widget) => [widget.type, widget.component]));
  components.set('funnel-chart', FunnelChartWidget);
  components.set('radar-chart', RadarChartWidget);
  components.set('gauge-chart', GaugeChartWidget);
  components.set('dual-axes-chart', DualAxesChartWidget);
  components.set('heatmap-chart', HighDensityChartWidget);
  components.set('treemap-chart', HighDensityChartWidget);
  components.set('sankey-chart', HighDensityChartWidget);
  components.set('waterfall-chart', HighDensityChartWidget);
  components.set('sparkline-metric', HighDensityChartWidget);
  components.set('synced-line-chart', HighDensityChartWidget);

  return defineSurfaceCatalog({
    ...definitions,
    widgets: definitions.widgets.map((widget) => {
      const component = components.get(widget.type);
      if (!component) throw new Error(`Missing renderer for ${widget.type}`);
      return { ...widget, component };
    }),
  });
}
