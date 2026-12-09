export { default as EChart, type EChartsNamespaceLike } from './EChart.svelte';
export {
  SVADMIN_CHART_PALETTE,
  SVADMIN_CHART_PALETTE_LIGHT,
  SVADMIN_CHART_PALETTE_DARK,
  createSvadminEChartsTheme,
  registerSvadminEChartsTheme,
  resolveEChartsColorMode,
  resolveSvadminEChartsTokens,
  type SvadminThemeMode,
  type SvadminEChartsPaletteTokens,
  type SvadminEChartsTheme,
  type EChartsThemeRegistrar,
} from './svadmin-echarts-theme.js';
export {
  createLineOption,
  createBarOption,
  createPieOption,
  createRadarOption,
  type EChartsLineSeriesInput,
  type EChartsLinePresetInput,
  type EChartsBarSeriesInput,
  type EChartsBarPresetInput,
  type EChartsPieDatum,
  type EChartsPiePresetInput,
  type EChartsRadarIndicator,
  type EChartsRadarSeriesInput,
  type EChartsRadarPresetInput,
} from './echarts-presets.js';
export type { EChartsCoreOption, EChartsInitOpts, EChartsType, ECElementEvent } from 'echarts/core';
