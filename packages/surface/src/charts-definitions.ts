import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import { styledSurfaceDefinitions } from './builtin-definitions.js';
import type { JsonObject, SurfaceCatalog, SurfaceWidgetDefinition } from './types.js';

const fieldKeySchema = Type.String({
  minLength: 1,
  maxLength: 64,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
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

export type FunnelChartWidgetProps = Static<typeof funnelChartPropsSchema>;
export type RadarChartWidgetProps = Static<typeof radarChartPropsSchema>;
export type GaugeChartWidgetProps = Static<typeof gaugeChartPropsSchema>;
export type DualAxesChartWidgetProps = Static<typeof dualAxesChartPropsSchema>;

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
];

/**
 * 在现有 Surface 目录上组合扩展 `@svadmin/charts` 高级统计图表（Funnel/Radar/Gauge/DualAxes）无渲染契约。
 */
export function createChartsSurfaceDefinitions(
  base: SurfaceCatalog = styledSurfaceDefinitions,
): SurfaceCatalog {
  const reserved = new Set(chartsSurfaceWidgetDefinitions.map((widget) => widget.type));
  if (base.widgets.some((widget) => reserved.has(widget.type))) {
    throw new Error('Charts surface widget type is already registered');
  }
  return {
    version: `${base.version}+charts/v1`,
    widgets: [...base.widgets, ...chartsSurfaceWidgetDefinitions],
  };
}
