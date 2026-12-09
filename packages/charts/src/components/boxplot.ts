export interface BoxPlotGroup {
  label: string;
  values: number[];
  color?: string | undefined;
}

export interface BoxPlotSeriesInput {
  name: string;
  data: BoxPlotGroup[];
  color?: string | undefined;
}

export interface BoxPlotStats {
  label: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean?: number | undefined;
  seriesName?: string | undefined;
  outliers: number[];
  color?: string | undefined;
}
