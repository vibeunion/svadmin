export { default as LayerChartContainer } from './LayerChartContainer.svelte';
export { default as LayerChartTooltip } from './LayerChartTooltip.svelte';
export {
  LAYERCHART_PALETTE,
  LAYERCHART_CONTEXT_KEY,
  createLayerChartConfig,
  resolveLayerChartColor,
  buildLayerChartCssVars,
  sanitizeLayerChartKey,
  type LayerChartConfig,
  type LayerChartConfigItem,
  type LayerChartThemePair,
  type LayerChartContextValue,
} from './config.js';

export {
  Chart,
  Svg,
  Canvas,
  Html,
  Axis,
  Grid,
  Bars,
  Bar,
  Spline,
  Area,
  Pie,
  Arc,
  Points,
  Highlight,
  Tooltip,
  Labels,
  Legend,
  Rule,
  LinearGradient,
  Group,
  Text,
  Circle,
  Rect,
  Line,
  Layer,
} from 'layerchart';
export type { ChartProps } from 'layerchart';
