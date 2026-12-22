import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import { styledSurfaceDefinitions } from './builtin-definitions.js';
import type { JsonObject, SurfaceCatalog, SurfaceWidgetDefinition } from './types.js';

const fieldKeySchema = Type.String({
  minLength: 1,
  maxLength: 64,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
});

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_]*$',
});

export const funnelChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    stageField: fieldKeySchema,
    valueField: fieldKeySchema,
    showValue: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const radarChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    indicatorField: fieldKeySchema,
    valueFields: Type.Array(fieldKeySchema, { minItems: 1, maxItems: 6 }),
    maxValue: Type.Optional(Type.Number({ minimum: 1 })),
    showLegend: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const gaugeChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    target: Type.Optional(Type.Number()),
    shape: Type.Optional(
      Type.Union([
        Type.Literal('half'),
        Type.Literal('arc'),
        Type.Literal('circle'),
      ]),
    ),
  },
  { additionalProperties: false },
);

export const dualAxesChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    xField: fieldKeySchema,
    barField: fieldKeySchema,
    lineField: fieldKeySchema,
    barLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    lineLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
  },
  { additionalProperties: false },
);

export const heatmapChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    xField: fieldKeySchema,
    yField: fieldKeySchema,
    valueField: fieldKeySchema,
    max: Type.Optional(Type.Number({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const treemapChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    nameField: fieldKeySchema,
    valueField: fieldKeySchema,
    groupField: Type.Optional(fieldKeySchema),
    drillable: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const sankeyChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    sourceField: fieldKeySchema,
    targetField: fieldKeySchema,
    valueField: fieldKeySchema,
  },
  { additionalProperties: false },
);

export const waterfallChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    labelField: fieldKeySchema,
    valueField: fieldKeySchema,
    typeField: Type.Optional(fieldKeySchema),
    showLegend: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const sparklineMetricPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    valueField: fieldKeySchema,
    variant: Type.Optional(
      Type.Union([
        Type.Literal('line'),
        Type.Literal('area'),
        Type.Literal('column'),
        Type.Literal('ring'),
      ]),
    ),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    prefix: Type.Optional(Type.String({ maxLength: 16 })),
  },
  { additionalProperties: false },
);

export const syncedLineChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    labelField: fieldKeySchema,
    valueField: fieldKeySchema,
    syncId: Type.String({ minLength: 1, maxLength: 48 }),
    connectNulls: Type.Optional(Type.Boolean()),
    brush: Type.Optional(Type.Boolean()),
    brushStartParam: Type.Optional(paramRefSchema),
    brushEndParam: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export type FunnelChartWidgetProps = Static<typeof funnelChartPropsSchema>;
export type RadarChartWidgetProps = Static<typeof radarChartPropsSchema>;
export type GaugeChartWidgetProps = Static<typeof gaugeChartPropsSchema>;
export type DualAxesChartWidgetProps = Static<typeof dualAxesChartPropsSchema>;
export type HeatmapChartWidgetProps = Static<typeof heatmapChartPropsSchema>;
export type TreemapChartWidgetProps = Static<typeof treemapChartPropsSchema>;
export type SankeyChartWidgetProps = Static<typeof sankeyChartPropsSchema>;
export type WaterfallChartWidgetProps = Static<typeof waterfallChartPropsSchema>;
export type SparklineMetricWidgetProps = Static<typeof sparklineMetricPropsSchema>;
export type SyncedLineChartWidgetProps = Static<typeof syncedLineChartPropsSchema>;

export const chartsSurfaceWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'funnel-chart',
    dataKind: 'items',
    propsSchema: funnelChartPropsSchema,
    description: 'Conversion funnel chart bound to /items; clicking a stage emits onSelectRecord for $params drill-down.',
    examples: [{ title: 'Lead Conversion Funnel', stageField: 'stage', valueField: 'count', showValue: true }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(funnelChartPropsSchema, props);
      return [decoded.stageField, decoded.valueField];
    },
  },
  {
    type: 'radar-chart',
    dataKind: 'items',
    propsSchema: radarChartPropsSchema,
    description: 'Multi-axis radar comparison chart bound to /items; clicking an axis point triggers $params drill-down.',
    examples: [{ title: 'SLA Capability Radar', indicatorField: 'dimension', valueFields: ['score'] }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(radarChartPropsSchema, props);
      return [decoded.indicatorField, ...decoded.valueFields];
    },
  },
  {
    type: 'gauge-chart',
    dataKind: 'scalar',
    propsSchema: gaugeChartPropsSchema,
    description: 'Scalar KPI gauge dial bound to /total or a single numeric record field.',
    examples: [{ title: 'Cluster Saturation', min: 0, max: 100, unit: '%', target: 80 }],
  },
  {
    type: 'dual-axes-chart',
    dataKind: 'items',
    propsSchema: dualAxesChartPropsSchema,
    description: 'Dual-axes bar + line chart bound to /items for volume vs rate comparisons with click drill-down.',
    examples: [{ title: 'Orders vs Margin', xField: 'month', barField: 'orders', lineField: 'marginPct' }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(dualAxesChartPropsSchema, props);
      return [decoded.xField, decoded.barField, decoded.lineField];
    },
  },
  {
    type: 'heatmap-chart',
    dataKind: 'items',
    propsSchema: heatmapChartPropsSchema,
    description: '2D density or cohort retention heatmap bound to /items with X/Y cell drill-down.',
    examples: [{ title: 'Cohort Retention Heatmap', xField: 'week', yField: 'cohort', valueField: 'retentionPct' }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(heatmapChartPropsSchema, props);
      return [decoded.xField, decoded.yField, decoded.valueField];
    },
  },
  {
    type: 'treemap-chart',
    dataKind: 'items',
    propsSchema: treemapChartPropsSchema,
    description: 'Hierarchical proportional treemap bound to /items with optional groupField nesting and breadcrumb drill-down.',
    examples: [{ title: 'Cost Allocation Treemap', nameField: 'service', valueField: 'spend', groupField: 'team' }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(treemapChartPropsSchema, props);
      return decoded.groupField ? [decoded.nameField, decoded.valueField, decoded.groupField] : [decoded.nameField, decoded.valueField];
    },
  },
  {
    type: 'sankey-chart',
    dataKind: 'items',
    propsSchema: sankeyChartPropsSchema,
    description: 'Directed flow Sankey diagram bound to /items edge rows (sourceField -> targetField -> valueField).',
    examples: [{ title: 'Traffic Flow Sankey', sourceField: 'fromStage', targetField: 'toStage', valueField: 'sessions' }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(sankeyChartPropsSchema, props);
      return [decoded.sourceField, decoded.targetField, decoded.valueField];
    },
  },
  {
    type: 'waterfall-chart',
    dataKind: 'items',
    propsSchema: waterfallChartPropsSchema,
    description: 'Cumulative variance waterfall chart bound to /items showing positive, negative, and total steps.',
    examples: [{ title: 'Net Revenue Bridge', labelField: 'step', valueField: 'delta', showLegend: true }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(waterfallChartPropsSchema, props);
      return decoded.typeField ? [decoded.labelField, decoded.valueField, decoded.typeField] : [decoded.labelField, decoded.valueField];
    },
  },
  {
    type: 'sparkline-metric',
    dataKind: 'items',
    propsSchema: sparklineMetricPropsSchema,
    description: 'Compact KPI summary card with latest headline figure and inline TinySparkline trend.',
    examples: [{ title: 'Throughput Trend', valueField: 'rps', variant: 'area', unit: ' req/s' }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(sparklineMetricPropsSchema, props);
      return [decoded.valueField];
    },
  },
  {
    type: 'synced-line-chart',
    dataKind: 'items',
    propsSchema: syncedLineChartPropsSchema,
    description: 'Crosshair- and Brush-synchronized time-series chart sharing syncId across sibling charts, preserving null gaps and writing brushed range to [$start, $end] params.',
    examples: [{ title: 'P99 Latency (ms)', labelField: 'ts', valueField: 'p99', syncId: 'ops-window', connectNulls: false, brush: true }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(syncedLineChartPropsSchema, props);
      return [decoded.labelField, decoded.valueField];
    },
  },
];

/**
 * 在现有 Surface 目录上组合扩展 `@svadmin/charts` 高级统计与联动图表无渲染契约。
 */
export function createChartsSurfaceDefinitions(
  base: SurfaceCatalog = styledSurfaceDefinitions,
): SurfaceCatalog {
  const reserved = new Set(chartsSurfaceWidgetDefinitions.map((widget) => widget.type));
  if (base.widgets.some((widget) => reserved.has(widget.type))) {
    throw new Error('Charts surface widget type is already registered');
  }
  return {
    version: `${base.version}+charts/v2`,
    widgets: [...base.widgets, ...chartsSurfaceWidgetDefinitions],
  };
}
