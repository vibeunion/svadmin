/**
 * Horizon-7 Rich Enterprise & Drilldown OpenUI Widget Definitions (`@svadmin/surface/rich`).
 *
 * Expands SVAdmin's OpenUI catalog with 8 high-frequency enterprise & drilldown widgets:
 * - `steps-progress`: Multi-stage workflow/approval stepper
 * - `audit-timeline`: Chronological event & audit log timeline
 * - `area-chart`: Filled trend area chart with domain padding
 * - `stacked-bar-chart`: Multi-series stacked composition bar chart
 * - `scatter-chart`: 2D XY scatter plot with mandatory `domainPaddingRatio` (preventing edge point clipping)
 * - `inline-editable-table`: In-canvas editable grid emitting validated row patches
 * - `drawer-block`: Slide-over drilldown container nesting child `widgetIds` without page navigation
 * - `modal-block`: Dialog drilldown container nesting child `widgetIds`
 */

import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import type { JsonObject, SurfaceWidgetDefinition } from './types.js';

const idTokenSchema = Type.String({
  minLength: 1,
  maxLength: 64,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
});

export const stepsProgressPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    currentStep: Type.Number({ minimum: 0, maximum: 20 }),
    steps: Type.Array(
      Type.Object(
        {
          key: idTokenSchema,
          label: Type.String({ minLength: 1, maxLength: 48 }),
          description: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
          status: Type.Optional(
            Type.Union([
              Type.Literal('wait'),
              Type.Literal('process'),
              Type.Literal('finish'),
              Type.Literal('error'),
            ]),
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 12 },
    ),
  },
  { additionalProperties: false },
);

export const auditTimelinePropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    timeField: Type.Optional(idTokenSchema),
    titleField: Type.Optional(idTokenSchema),
    actorField: Type.Optional(idTokenSchema),
    items: Type.Optional(
      Type.Array(
        Type.Object(
          {
            id: Type.String({ minLength: 1, maxLength: 48 }),
            timestamp: Type.String({ minLength: 1, maxLength: 48 }),
            title: Type.String({ minLength: 1, maxLength: 120 }),
            detail: Type.Optional(Type.String({ minLength: 1, maxLength: 240 })),
            tone: Type.Optional(
              Type.Union([
                Type.Literal('neutral'),
                Type.Literal('positive'),
                Type.Literal('warning'),
                Type.Literal('danger'),
              ]),
            ),
          },
          { additionalProperties: false },
        ),
        { maxItems: 30 },
      ),
    ),
  },
  { additionalProperties: false },
);

export const areaChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    xField: idTokenSchema,
    yField: idTokenSchema,
    smooth: Type.Optional(Type.Boolean()),
    fillOpacity: Type.Optional(Type.Number({ minimum: 0.05, maximum: 0.9 })),
  },
  { additionalProperties: false },
);

export const stackedBarChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    categoryField: idTokenSchema,
    seriesFields: Type.Array(idTokenSchema, { minItems: 1, maxItems: 6 }),
    horizontal: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const scatterChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    xField: idTokenSchema,
    yField: idTokenSchema,
    labelField: Type.Optional(idTokenSchema),
    /** Inner axis domain padding ratio (default `0.08`) so extreme min/max points never clip on chart edges. */
    domainPaddingRatio: Type.Optional(Type.Number({ minimum: 0.02, maximum: 0.25 })),
  },
  { additionalProperties: false },
);

export const inlineEditableTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    rowKeyField: Type.Optional(idTokenSchema),
    submitLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    columns: Type.Array(
      Type.Object(
        {
          field: idTokenSchema,
          label: Type.String({ minLength: 1, maxLength: 48 }),
          editable: Type.Optional(Type.Boolean()),
          kind: Type.Optional(
            Type.Union([Type.Literal('text'), Type.Literal('number'), Type.Literal('select')]),
          ),
          options: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 32 }), { maxItems: 20 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 12 },
    ),
  },
  { additionalProperties: false },
);

export const drawerBlockPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    triggerLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    subtitle: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    defaultOpen: Type.Optional(Type.Boolean()),
    placement: Type.Optional(Type.Union([Type.Literal('right'), Type.Literal('left')])),
    widgetIds: Type.Array(idTokenSchema, { minItems: 0, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const modalBlockPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    triggerLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    description: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    defaultOpen: Type.Optional(Type.Boolean()),
    widgetIds: Type.Array(idTokenSchema, { minItems: 0, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export type StepsProgressWidgetProps = Static<typeof stepsProgressPropsSchema>;
export type AuditTimelineWidgetProps = Static<typeof auditTimelinePropsSchema>;
export type AreaChartWidgetProps = Static<typeof areaChartPropsSchema>;
export type StackedBarChartWidgetProps = Static<typeof stackedBarChartPropsSchema>;
export type ScatterChartWidgetProps = Static<typeof scatterChartPropsSchema>;
export type InlineEditableTableWidgetProps = Static<typeof inlineEditableTablePropsSchema>;
export type DrawerBlockWidgetProps = Static<typeof drawerBlockPropsSchema>;
export type ModalBlockWidgetProps = Static<typeof modalBlockPropsSchema>;

export const enterpriseDrilldownWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'steps-progress',
    dataKind: 'none',
    propsSchema: stepsProgressPropsSchema,
    description: 'Multi-stage workflow or approval progress stepper highlighting current, completed, and error steps.',
    examples: [{
      title: 'Order Fulfillment',
      currentStep: 1,
      steps: [
        { key: 'created', label: 'Created', status: 'finish' },
        { key: 'review', label: 'Risk Review', status: 'process' },
      ],
    }],
  },
  {
    type: 'audit-timeline',
    dataKind: 'none',
    propsSchema: auditTimelinePropsSchema,
    description: 'Chronological operational or compliance audit timeline displaying timestamped milestones.',
    examples: [{
      title: 'Approval Trail',
      items: [{ id: 'ev1', timestamp: '2026-12-22 10:00', title: 'Policy verified', tone: 'positive' }],
    }],
  },
  {
    type: 'area-chart',
    dataKind: 'items',
    propsSchema: areaChartPropsSchema,
    description: 'Filled trend area chart bound to /items; clicking data points emits select-record for $param cross-filtering.',
    examples: [{ title: 'Daily Throughput', xField: 'day', yField: 'volume', fillOpacity: 0.22 }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(areaChartPropsSchema, props);
      return [decoded.xField, decoded.yField];
    },
  },
  {
    type: 'stacked-bar-chart',
    dataKind: 'items',
    propsSchema: stackedBarChartPropsSchema,
    description: 'Multi-series stacked bar chart comparing category composition across up to 6 numeric seriesFields.',
    examples: [{ title: 'Spend by Tier', categoryField: 'region', seriesFields: ['compute', 'storage'] }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(stackedBarChartPropsSchema, props);
      return [decoded.categoryField, ...decoded.seriesFields];
    },
  },
  {
    type: 'scatter-chart',
    dataKind: 'items',
    propsSchema: scatterChartPropsSchema,
    description: '2D XY scatter plot with automatic domain padding so extreme points never clip on chart borders.',
    examples: [{ title: 'Latency vs Payload', xField: 'payloadKb', yField: 'latencyMs', domainPaddingRatio: 0.1 }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(scatterChartPropsSchema, props);
      return [decoded.xField, decoded.yField, ...(decoded.labelField ? [decoded.labelField] : [])];
    },
  },
  {
    type: 'inline-editable-table',
    dataKind: 'items',
    propsSchema: inlineEditableTablePropsSchema,
    description: 'In-canvas editable data table bound to /items; operator cell edits emit controlled submit-values patches.',
    examples: [{
      title: 'Quota Adjustments',
      columns: [
        { field: 'id', label: 'ID', editable: false },
        { field: 'amount', label: 'Quota', editable: true, kind: 'number' },
      ],
    }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(inlineEditableTablePropsSchema, props);
      return [
        ...(decoded.rowKeyField ? [decoded.rowKeyField] : []),
        ...decoded.columns.map((c) => c.field),
      ];
    },
  },
  {
    type: 'drawer-block',
    dataKind: 'none',
    propsSchema: drawerBlockPropsSchema,
    description: 'Slide-over drilldown drawer container nesting child widgetIds for in-place detail inspection without leaving the page.',
    examples: [{ title: 'Record Drilldown', triggerLabel: 'Inspect Details', widgetIds: [] }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(drawerBlockPropsSchema, props);
      return decoded.widgetIds;
    },
  },
  {
    type: 'modal-block',
    dataKind: 'none',
    propsSchema: modalBlockPropsSchema,
    description: 'Modal dialog container nesting child widgetIds for focused confirmation or secondary drilldown forms.',
    examples: [{ title: 'Quick Edit Modal', triggerLabel: 'Open Dialog', widgetIds: [] }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(modalBlockPropsSchema, props);
      return decoded.widgetIds;
    },
  },
];
