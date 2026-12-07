import { describe, expect, it } from 'vitest';
import {
  AreaChart,
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  RadarChart,
  GaugeChart,
  SpeedometerGauge,
  FunnelChart,
  HeatmapChart,
  WaterfallChart,
  RoseChart,
  DonutChart,
  TreemapChart,
  SankeyChart,
  BoxPlotChart,
  SunburstChart,
  GraphChart,
  BubbleChart,
  CandlestickChart,
  BulletChart,
  RadialBarChart,
  DualAxesChart,
  LiquidChart,
  HistogramChart,
  CalendarHeatmapChart,
  WordCloudChart,
  ChordChart,
} from './index.js';

describe('@svadmin/charts unified exports', () => {
  it('exports all basic SVG charts and advanced statistical charts cleanly', () => {
    const allExports = [
      AreaChart,
      BarChart,
      LineChart,
      PieChart,
      ScatterChart,
      RadarChart,
      GaugeChart,
      FunnelChart,
      HeatmapChart,
      WaterfallChart,
      RoseChart,
      DonutChart,
      TreemapChart,
      SankeyChart,
      BoxPlotChart,
      SunburstChart,
      GraphChart,
      BubbleChart,
      CandlestickChart,
      BulletChart,
      RadialBarChart,
      DualAxesChart,
      LiquidChart,
      HistogramChart,
      CalendarHeatmapChart,
      WordCloudChart,
      ChordChart,
    ];
    for (const component of allExports) {
      expect(component).toBeDefined();
    }
    expect(SpeedometerGauge).toBe(GaugeChart);
  });
});
